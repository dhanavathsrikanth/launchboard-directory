import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import {
  WEBHOOK_EVENTS,
  type WebhookDeliverableEvent,
  type WebhookEventKey,
  type WebhookKind,
} from './webhook-events';

export {
  WEBHOOK_EVENTS,
  type WebhookDeliverableEvent,
  type WebhookEventKey,
  type WebhookKind,
};

const EVENT_KEY_SET = new Set<string>(WEBHOOK_EVENTS.map((e) => e.key));

export function isWebhookEventKey(value: string): value is WebhookEventKey {
  return EVENT_KEY_SET.has(value);
}

export function normalizeWebhookEvents(values: Iterable<unknown>): WebhookEventKey[] {
  const unique = new Set<WebhookEventKey>();
  for (const v of values) {
    const key = String(v).trim();
    if (isWebhookEventKey(key)) unique.add(key);
  }
  return [...unique];
}

export function detectWebhookKind(urlString: string): WebhookKind {
  try {
    const u = new URL(urlString);
    const host = u.hostname.toLowerCase();
    if (host === 'hooks.slack.com' || host.endsWith('.hooks.slack.com')) {
      return 'slack';
    }
    if (
      (host === 'discord.com' || host === 'discordapp.com' || host === 'ptb.discord.com' || host === 'canary.discord.com') &&
      u.pathname.startsWith('/api/webhooks/')
    ) {
      return 'discord';
    }
  } catch {
    // Fall through to json.
  }
  return 'json';
}

export type ParsedWebhookUrl =
  | { ok: true; url: string; hostname: string; kind: WebhookKind }
  | { ok: false; error: string };

/** Synchronous static validation before async DNS lookup (`publicHost`). */
export function parseWebhookUrl(raw: string): ParsedWebhookUrl {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) {
    return { ok: false, error: 'Enter a webhook URL under 500 characters.' };
  }
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Enter a valid HTTPS webhook URL.' };
  }
  if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443')) {
    return { ok: false, error: 'Webhook endpoints must use HTTPS on the standard port with no credentials.' };
  }
  const host = url.hostname.toLowerCase();
  if (
    isIP(host) ||
    host === 'localhost' ||
    !host.includes('.') ||
    /\.(local|localhost|internal|test|invalid|home\.arpa)$/i.test(host)
  ) {
    return { ok: false, error: 'Use a public domain name rather than localhost, an IP, or an internal host.' };
  }
  return {
    ok: true,
    url: url.href,
    hostname: host,
    kind: detectWebhookKind(url.href),
  };
}

export function generateWebhookSecret(): string {
  return `whsec_${randomBytes(24).toString('hex')}`;
}

export function maskWebhookSecret(secret: string): string {
  const tail = secret.slice(-4);
  return secret.startsWith('whsec_') ? `whsec_...${tail}` : `...${tail}`;
}

export function signWebhookPayload(secret: string, timestampSec: number, rawBody: string): string {
  const sig = createHmac('sha256', secret).update(`${timestampSec}.${rawBody}`).digest('hex');
  return `t=${timestampSec},v1=${sig}`;
}

export function verifyWebhookSignature(
  secret: string,
  header: string | null | undefined,
  rawBody: string,
  toleranceSec = 300,
  nowSec = Math.floor(Date.now() / 1000),
): boolean {
  if (!header) return false;
  let timestamp: number | null = null;
  let signature: string | null = null;
  for (const part of header.split(',')) {
    const [k, v] = part.trim().split('=', 2);
    if (k === 't' && /^\d+$/.test(v ?? '')) timestamp = Number(v);
    if (k === 'v1' && v) signature = v;
  }
  if (timestamp === null || !signature) return false;
  if (Math.abs(nowSec - timestamp) > toleranceSec) return false;

  const expected = createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex');
  const a = Buffer.from(signature, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

export function webhookRetryDelay(attempt: number): number {
  return Math.min(3600, 30 * 2 ** Math.max(0, attempt - 1));
}

export interface WebhookEnvelope {
  id: string;
  event: WebhookDeliverableEvent;
  createdAt: string;
  data: Record<string, unknown>;
}

function absoluteLink(siteUrl: string, pathOrUrl: unknown): string {
  const raw = String(pathOrUrl ?? '').trim();
  if (!raw) return siteUrl;
  if (/^https?:\/\//i.test(raw)) return raw;
  return `${siteUrl.replace(/\/$/, '')}${raw.startsWith('/') ? '' : '/'}${raw}`;
}

interface SummaryCard {
  title: string;
  text: string;
  url: string;
  fields: { name: string; value: string }[];
  color: number;
}

function summarizeWebhookEvent(envelope: WebhookEnvelope, siteUrl: string): SummaryCard {
  const d = envelope.data;
  const productName = String(d.productName ?? 'Your product');
  const url = absoluteLink(siteUrl, d.url ?? d.href ?? '/dashboard');

  switch (envelope.event) {
    case 'review.created':
      return {
        title: `New ${d.rating ?? 5}★ review on ${productName}`,
        text: String(d.excerpt ?? `${String(d.authorName ?? 'A user')} posted a review.`),
        url,
        fields: [
          { name: 'Reviewer', value: String(d.authorName ?? 'Community member') },
          { name: 'Rating', value: `${d.rating ?? 5} / 5` },
        ],
        color: 0x10b981,
      };
    case 'comment.created':
      return {
        title: `New discussion on ${productName}`,
        text: String(d.excerpt ?? `${String(d.authorName ?? 'Someone')} left a comment.`),
        url,
        fields: [{ name: 'Author', value: String(d.authorName ?? 'Community member') }],
        color: 0x3b82f6,
      };
    case 'ai.spike':
      return {
        title: `AI visibility spike for ${productName}`,
        text: `${Number(d.dailyHits ?? 0)} live AI & MCP fetches recorded today (${String(d.day ?? 'UTC')}).`,
        url,
        fields: [
          { name: 'Daily AI fetches', value: String(d.dailyHits ?? 0) },
          { name: 'Top channel', value: String(d.topChannel ?? 'mcp') },
        ],
        color: 0x8b5cf6,
      };
    case 'launch.rank_finalized':
      return {
        title: `Week ${d.week ?? ''} finalized: ${productName} finished #${d.finalRank ?? ''}`,
        text: `Finalized with ${Number(d.finalUpvotes ?? 0)} upvotes. Your immutable Launch Kit & SVG badge are ready.`,
        url,
        fields: [
          { name: 'Final rank', value: `#${d.finalRank ?? '-'}` },
          { name: 'Final upvotes', value: String(d.finalUpvotes ?? 0) },
        ],
        color: 0xf59e0b,
      };
    case 'deliverable.live':
      return {
        title: `Live directory link: ${String(d.directoryName ?? 'Directory')}`,
        text: d.liveUrl
          ? `Verified live listing at ${String(d.liveUrl)}`
          : `${productName} was marked live in ${String(d.directoryName ?? 'a directory')}.`,
        url: absoluteLink(siteUrl, d.liveUrl ?? url),
        fields: [
          { name: 'Directory', value: String(d.directoryName ?? 'Directory') },
          { name: 'Link type', value: d.followed === true ? 'Dofollow' : d.followed === false ? 'Nofollow' : 'Listed' },
        ],
        color: 0x059669,
      };
    case 'digest.weekly':
      return {
        title: `Weekly ROI Digest (${String(d.weekKey ?? 'Last 7d')})`,
        text: String(d.summaryLine ?? 'Your weekly Launchboard performance summary is ready.'),
        url,
        fields: [
          { name: 'Views (7d)', value: String(d.views ?? 0) },
          { name: 'Clicks (7d)', value: String(d.clicks ?? 0) },
          { name: 'AI & MCP reads', value: String(d.aiFetches ?? 0) },
          { name: 'Verified links', value: String(d.liveDeliverables ?? 0) },
        ],
        color: 0x0f172a,
      };
    case 'webhook.test':
    default:
      return {
        title: 'Launchboard webhook test ping',
        text: 'Your webhook endpoint is connected and receiving signed Launchboard events.',
        url,
        fields: [{ name: 'Status', value: 'Healthy' }],
        color: 0x64748b,
      };
  }
}

export function formatWebhookBody(
  kind: WebhookKind,
  envelope: WebhookEnvelope,
  siteUrl: string,
): Record<string, unknown> {
  if (kind === 'json') {
    return {
      id: envelope.id,
      event: envelope.event,
      createdAt: envelope.createdAt,
      data: envelope.data,
    };
  }

  const card = summarizeWebhookEvent(envelope, siteUrl);

  if (kind === 'slack') {
    const fieldLines = card.fields.map((f) => `*${f.name}:* ${f.value}`).join('  ·  ');
    return {
      text: `${card.title} — ${card.text}`,
      blocks: [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*${card.title}*\n${card.text}${fieldLines ? `\n${fieldLines}` : ''}`,
          },
        },
        {
          type: 'context',
          elements: [
            {
              type: 'mrkdwn',
              text: `<${card.url}|Open in Launchboard> · \`${envelope.event}\``,
            },
          ],
        },
      ],
    };
  }

  return {
    content: `${card.title} — ${card.url}`,
    embeds: [
      {
        title: card.title,
        description: card.text,
        url: card.url,
        color: card.color,
        fields: card.fields.map((f) => ({ name: f.name, value: f.value, inline: true })),
        timestamp: envelope.createdAt,
        footer: { text: `Launchboard · ${envelope.event}` },
      },
    ],
  };
}
