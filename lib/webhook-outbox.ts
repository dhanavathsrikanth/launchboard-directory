import 'server-only';
import { request, type RequestOptions } from 'node:https';
import { after } from 'next/server';
import { sql } from './db';
import { safelyDispatchReviewEmails } from './email-outbox';
import { publicHost } from './safe-fetch';
import { SITE } from './site';
import {
  formatWebhookBody,
  maskWebhookSecret,
  parseWebhookUrl,
  signWebhookPayload,
  webhookRetryDelay,
  type WebhookDeliverableEvent,
  type WebhookEventKey,
  type WebhookKind,
} from './webhooks';

const MISSING_SCHEMA = new Set(['42P01', '42703']);
function isMissingSchema(err: unknown): boolean {
  const code =
    (err as { code?: string; cause?: { code?: string } })?.code ??
    (err as { cause?: { code?: string } })?.cause?.code;
  return Boolean(code && MISSING_SCHEMA.has(code));
}

export class WebhookDeliveryError extends Error {
  constructor(
    public status: number,
    message?: string,
  ) {
    super(message ?? `Webhook endpoint returned HTTP ${status}`);
  }
  get retryable(): boolean {
    return this.status === 429 || this.status >= 500;
  }
}

export interface DispatchAttemptResult {
  ok: boolean;
  status: number | null;
  latencyMs: number;
  retryable: boolean;
  error: string | null;
}

/** Pins DNS resolution via publicHost() on every delivery attempt to prevent DNS-rebinding SSRF. */
export async function deliverWebhookOnce(params: {
  deliveryId: string;
  url: string;
  kind: WebhookKind;
  secret: string;
  event: WebhookDeliverableEvent;
  createdAt: string;
  payload: Record<string, unknown>;
  timeoutMs?: number;
}): Promise<DispatchAttemptResult> {
  const startedAt = Date.now();
  const parsed = parseWebhookUrl(params.url);
  if (!parsed.ok) {
    return { ok: false, status: null, latencyMs: 0, retryable: false, error: parsed.error };
  }

  const targetUrl = new URL(parsed.url);
  const bodyObj = formatWebhookBody(
    params.kind,
    {
      id: params.deliveryId,
      event: params.event,
      createdAt: params.createdAt,
      data: params.payload,
    },
    SITE.url,
  );
  const rawBody = JSON.stringify(bodyObj);
  const timestampSec = Math.floor(Date.now() / 1000);
  const signature = signWebhookPayload(params.secret, timestampSec, rawBody);

  try {
    const address = await publicHost(targetUrl.hostname);
    const status = await new Promise<number>((resolve, reject) => {
      const req = request(
        targetUrl,
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json; charset=utf-8',
            'content-length': Buffer.byteLength(rawBody),
            'user-agent': 'LaunchboardWebhooks/1.0',
            'x-launchboard-event': params.event,
            'x-launchboard-delivery': params.deliveryId,
            'x-launchboard-signature': signature,
          },
          lookup: ((_host: unknown, options: unknown, callback: Function) => {
            if ((options as { all?: boolean })?.all) callback(null, [address]);
            else callback(null, address.address, address.family);
          }) as RequestOptions['lookup'],
        },
        (res) => {
          // Drain limited bytes and close socket promptly.
          let received = 0;
          res.on('data', (chunk: Buffer) => {
            received += chunk.length;
            if (received > 32_768) res.destroy();
          });
          res.on('end', () => resolve(res.statusCode ?? 0));
          res.on('error', reject);
        },
      );
      req.setTimeout(params.timeoutMs ?? 5000, () => {
        req.destroy(new Error('Webhook endpoint timed out.'));
      });
      req.on('error', reject);
      req.write(rawBody);
      req.end();
    });

    const latencyMs = Math.max(1, Date.now() - startedAt);
    if (status >= 200 && status < 300) {
      return { ok: true, status, latencyMs, retryable: false, error: null };
    }
    const retryable = status === 429 || status >= 500;
    return {
      ok: false,
      status,
      latencyMs,
      retryable,
      error: `Endpoint returned HTTP ${status}`,
    };
  } catch (err) {
    const latencyMs = Math.max(1, Date.now() - startedAt);
    const message = err instanceof Error ? err.message : 'Webhook request failed.';
    const retryable = !/Private and reserved|public website hostname/i.test(message);
    return {
      ok: false,
      status: null,
      latencyMs,
      retryable,
      error: message.slice(0, 240),
    };
  }
}

export async function enqueueMakerEvent(input: {
  userId: string;
  event: WebhookEventKey;
  payload: Record<string, unknown>;
  dedupKey?: string;
}): Promise<number> {
  try {
    if (input.dedupKey) {
      const inserted = await sql`
        insert into maker_event_dedup (event_key)
        values (${input.dedupKey})
        on conflict (event_key) do nothing
        returning event_key
      `;
      if (!inserted.length) return 0;
    }

    const rows = await sql`
      insert into webhook_outbox (webhook_id, event_type, payload)
      select w.id, ${input.event}, ${JSON.stringify(input.payload)}::jsonb
      from maker_webhooks w
      where w.user_id = ${input.userId}::uuid
        and w.enabled = true
        and w.events ? ${input.event}
      returning id
    `;
    return rows.length;
  } catch (err) {
    if (!isMissingSchema(err)) console.error('enqueueMakerEvent error:', err);
    return 0;
  }
}

export async function enqueueMakerEmail(input: {
  userId: string;
  prefKey: 'updates' | 'rankings' | 'digest' | 'upvotes' | 'streaks';
  subject: string;
  body: string;
}): Promise<boolean> {
  try {
    const rows = await sql`
      with target as (
        select
          lower(u.email) as email,
          coalesce((mp.preferences ->> ${input.prefKey})::boolean, true) as enabled
        from neon_auth."user" u
        left join maker_profiles mp on mp.user_id = u.id
        where u.id = ${input.userId}::uuid
        limit 1
      )
      insert into email_outbox (recipient, subject, body)
      select t.email, ${input.subject.replace(/[\r\n]+/g, ' ').slice(0, 200)}, ${input.body}
      from target t
      where t.enabled = true and t.email <> ''
      returning id
    `;
    return rows.length > 0;
  } catch (err) {
    if (!isMissingSchema(err)) console.error('enqueueMakerEmail error:', err);
    return false;
  }
}

export async function dispatchWebhooks(limit = 10): Promise<{ sent: number; failed: number }> {
  let sent = 0;
  let failed = 0;
  const max = Math.min(Math.max(1, limit), 25);

  for (let i = 0; i < max; i++) {
    const leaseId = crypto.randomUUID();
    const rows = await sql`
      with candidate as (
        select id
        from webhook_outbox
        where status = 'pending' and next_attempt_at <= now()
        order by created_at asc
        for update skip locked
        limit 1
      )
      update webhook_outbox o
      set lease_id = ${leaseId}::uuid, next_attempt_at = now() + interval '2 minutes'
      from candidate c
      where o.id = c.id
      returning o.*
    `;
    if (!rows.length) break;

    const row = rows[0];
    const deliveryId = String(row.id);
    const webhookId = String(row.webhook_id);
    const attempts = Number(row.attempts ?? 0);

    if (attempts >= 5) {
      await sql`
        update webhook_outbox
        set status = 'failed',
            last_error = 'Maximum delivery attempts (5) reached.',
            lease_id = null
        where id = ${deliveryId}::uuid and lease_id = ${leaseId}::uuid
      `;
      failed++;
      continue;
    }

    const hooks = await sql`
      select url, kind, secret, enabled
      from maker_webhooks
      where id = ${webhookId}::uuid
      limit 1
    `;
    const hook = hooks[0];
    if (!hook || !hook.enabled) {
      await sql`
        update webhook_outbox
        set status = 'failed',
            last_error = 'Webhook endpoint is disabled or removed.',
            lease_id = null
        where id = ${deliveryId}::uuid and lease_id = ${leaseId}::uuid
      `;
      failed++;
      continue;
    }

    await sql`
      update webhook_outbox
      set attempts = attempts + 1
      where id = ${deliveryId}::uuid and lease_id = ${leaseId}::uuid
    `;

    const result = await deliverWebhookOnce({
      deliveryId,
      url: String(hook.url),
      kind: (String(hook.kind) as WebhookKind) || 'json',
      secret: String(hook.secret),
      event: String(row.event_type) as WebhookDeliverableEvent,
      createdAt: new Date(String(row.created_at)).toISOString(),
      payload: (row.payload ?? {}) as Record<string, unknown>,
    });

    if (result.ok) {
      await sql`
        update webhook_outbox
        set status = 'sent',
            response_status = ${result.status},
            latency_ms = ${result.latencyMs},
            last_error = null,
            sent_at = now(),
            lease_id = null
        where id = ${deliveryId}::uuid and lease_id = ${leaseId}::uuid
      `;
      sent++;
    } else {
      const nextStatus = result.retryable && attempts + 1 < 5 ? 'pending' : 'failed';
      const delaySec = webhookRetryDelay(attempts + 1);
      await sql`
        update webhook_outbox
        set status = ${nextStatus},
            response_status = ${result.status},
            latency_ms = ${result.latencyMs},
            last_error = ${result.error},
            next_attempt_at = now() + (${delaySec} * interval '1 second'),
            lease_id = null
        where id = ${deliveryId}::uuid and lease_id = ${leaseId}::uuid
      `;
      failed++;
    }
  }

  return { sent, failed };
}

export async function safelyDispatchWebhooks(limit = 10): Promise<void> {
  try {
    await dispatchWebhooks(limit);
  } catch (err) {
    if (!isMissingSchema(err)) console.error('safelyDispatchWebhooks error:', err);
  }
}

export function scheduleWebhookDispatch(): void {
  try {
    after(async () => {
      await Promise.all([safelyDispatchWebhooks(), safelyDispatchReviewEmails()]);
    });
  } catch {
    void Promise.all([safelyDispatchWebhooks(), safelyDispatchReviewEmails()]);
  }
}

export async function notifyAiSpikeIfCrossed(
  productIds: string[],
  channel: string,
  threshold = 5,
): Promise<void> {
  const unique = [...new Set(productIds)].slice(0, 10);
  if (!unique.length) return;
  try {
    const today = new Date().toISOString().slice(0, 10);
    const spiked = await sql`
      select
        p.id::text as product_id,
        p.name as product_name,
        p.maker_id::text as maker_id,
        sum(d.hits)::int as daily_hits
      from product_agent_daily d
      join products p on p.id = d.product_id
      where d.product_id = any(${unique}::uuid[])
        and d.day = ${today}
        and d.intent <> 'crawler_index'
        and p.status = 'approved'
        and p.maker_id is not null
      group by p.id, p.name, p.maker_id
      having sum(d.hits) >= ${threshold}
    `;
    let triggered = false;
    for (const row of spiked) {
      const pid = String(row.product_id);
      const makerId = String(row.maker_id);
      const productName = String(row.product_name);
      const dailyHits = Number(row.daily_hits ?? 0);
      const dedupKey = `ai.spike:${pid}:${today}`;
      const locked = await sql`
        insert into maker_event_dedup (event_key)
        values (${dedupKey})
        on conflict (event_key) do nothing
        returning event_key
      `;
      if (!locked.length) continue;

      triggered = true;
      const href = `/dashboard/analytics?days=7&product=${pid}`;
      await sql`
        insert into notifications (user_id, message, href)
        values (
          ${makerId}::uuid,
          ${`AI visibility spike: ${productName} reached ${dailyHits} live AI & MCP reads today.`},
          ${href}
        )
      `;
      await enqueueMakerEvent({
        userId: makerId,
        event: 'ai.spike',
        payload: {
          productId: pid,
          productName,
          dailyHits,
          topChannel: channel,
          day: today,
          url: href,
        },
      });
    }
    if (triggered) scheduleWebhookDispatch();
  } catch (err) {
    if (!isMissingSchema(err)) console.error('notifyAiSpikeIfCrossed error:', err);
  }
}

export async function sendTestWebhook(userId: string, webhookId: string): Promise<DispatchAttemptResult> {
  const rows = await sql`
    select id, label, url, kind, secret, enabled
    from maker_webhooks
    where id = ${webhookId}::uuid and user_id = ${userId}::uuid
    limit 1
  `;
  const hook = rows[0];
  if (!hook) {
    return { ok: false, status: null, latencyMs: 0, retryable: false, error: 'Webhook endpoint not found.' };
  }

  const createdAt = new Date().toISOString();
  const payload = {
    webhookId,
    label: String(hook.label),
    message: 'Launchboard test event delivered successfully.',
  };

  const inserted = await sql`
    insert into webhook_outbox (webhook_id, event_type, payload, attempts)
    values (${webhookId}::uuid, 'webhook.test', ${JSON.stringify(payload)}::jsonb, 1)
    returning id
  `;
  const deliveryId = String(inserted[0].id);

  const result = await deliverWebhookOnce({
    deliveryId,
    url: String(hook.url),
    kind: (String(hook.kind) as WebhookKind) || 'json',
    secret: String(hook.secret),
    event: 'webhook.test',
    createdAt,
    payload,
  });

  await sql`
    update webhook_outbox
    set status = ${result.ok ? 'sent' : 'failed'},
        response_status = ${result.status},
        latency_ms = ${result.latencyMs},
        last_error = ${result.error},
        sent_at = ${result.ok ? new Date().toISOString() : null}
    where id = ${deliveryId}::uuid
  `;

  return result;
}

export interface MaskedWebhookItem {
  id: string;
  label: string;
  url: string;
  kind: WebhookKind;
  maskedSecret: string;
  events: string[];
  enabled: boolean;
  createdAt: string;
}

export interface WebhookDeliveryLogItem {
  id: string;
  webhookId: string;
  webhookLabel: string;
  webhookKind: WebhookKind;
  eventType: string;
  status: string;
  attempts: number;
  responseStatus: number | null;
  latencyMs: number | null;
  lastError: string | null;
  createdAt: string;
  sentAt: string | null;
}

export async function getWebhookOverview(userId: string): Promise<{
  webhooks: MaskedWebhookItem[];
  deliveries: WebhookDeliveryLogItem[];
}> {
  try {
    const [hookRows, logRows] = await Promise.all([
      sql`
        select id, label, url, kind, secret, events, enabled, created_at
        from maker_webhooks
        where user_id = ${userId}::uuid
        order by created_at asc
        limit 10
      `,
      sql`
        select
          o.id,
          o.webhook_id,
          w.label as webhook_label,
          w.kind as webhook_kind,
          o.event_type,
          o.status,
          o.attempts,
          o.response_status,
          o.latency_ms,
          o.last_error,
          o.created_at,
          o.sent_at
        from webhook_outbox o
        join maker_webhooks w on w.id = o.webhook_id
        where w.user_id = ${userId}::uuid
        order by o.created_at desc
        limit 20
      `,
    ]);

    return {
      webhooks: hookRows.map((r) => ({
        id: String(r.id),
        label: String(r.label),
        url: String(r.url),
        kind: (String(r.kind) as WebhookKind) || 'json',
        maskedSecret: maskWebhookSecret(String(r.secret)),
        events: Array.isArray(r.events) ? r.events.map(String) : [],
        enabled: Boolean(r.enabled),
        createdAt: new Date(String(r.created_at)).toISOString(),
      })),
      deliveries: logRows.map((d) => ({
        id: String(d.id),
        webhookId: String(d.webhook_id),
        webhookLabel: String(d.webhook_label),
        webhookKind: (String(d.webhook_kind) as WebhookKind) || 'json',
        eventType: String(d.event_type),
        status: String(d.status),
        attempts: Number(d.attempts ?? 0),
        responseStatus: d.response_status !== null ? Number(d.response_status) : null,
        latencyMs: d.latency_ms !== null ? Number(d.latency_ms) : null,
        lastError: d.last_error ? String(d.last_error) : null,
        createdAt: new Date(String(d.created_at)).toISOString(),
        sentAt: d.sent_at ? new Date(String(d.sent_at)).toISOString() : null,
      })),
    };
  } catch (err) {
    if (!isMissingSchema(err)) console.error('getWebhookOverview error:', err);
    return { webhooks: [], deliveries: [] };
  }
}
