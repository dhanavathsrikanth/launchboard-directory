'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { sql } from '@/lib/db';
import { signedIn } from '@/lib/directory-data';
import { publicHost } from '@/lib/safe-fetch';
import {
  generateWebhookSecret,
  normalizeWebhookEvents,
  parseWebhookUrl,
} from '@/lib/webhooks';
import { sendTestWebhook } from '@/lib/webhook-outbox';

export type WebhookActionState = {
  error?: string;
  success?: string;
  revealedSecret?: string;
  revealedLabel?: string;
} | null;

const pingCooldown = new Map<string, number>();

export async function createWebhookAction(
  _prev: WebhookActionState,
  formData: FormData,
): Promise<WebhookActionState> {
  const user = await signedIn('/dashboard/settings');
  const labelRaw = String(formData.get('label') ?? '').trim().slice(0, 60);
  const label = labelRaw.length >= 2 ? labelRaw : 'Primary webhook';
  const rawUrl = String(formData.get('url') ?? '');
  const events = normalizeWebhookEvents(formData.getAll('events'));

  const parsed = parseWebhookUrl(rawUrl);
  if (!parsed.ok) return { error: parsed.error };
  if (!events.length) return { error: 'Choose at least one event to subscribe to.' };

  try {
    await publicHost(parsed.hostname);
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Webhook host could not be verified.' };
  }

  const existing = await sql`
    select count(*)::int as c
    from maker_webhooks
    where user_id = ${user.id}::uuid
  `;
  if (Number(existing[0]?.c ?? 0) >= 3) {
    return { error: 'You can configure up to 3 active webhook endpoints.' };
  }

  const secret = generateWebhookSecret();
  await sql`
    insert into maker_webhooks (user_id, label, url, kind, secret, events)
    values (
      ${user.id}::uuid,
      ${label},
      ${parsed.url},
      ${parsed.kind},
      ${secret},
      ${JSON.stringify(events)}::jsonb
    )
  `;

  revalidatePath('/dashboard/settings');
  return {
    success: `Webhook "${label}" created (${parsed.kind.toUpperCase()}).`,
    revealedSecret: secret,
    revealedLabel: label,
  };
}

export async function rotateWebhookSecretAction(
  _prev: WebhookActionState,
  formData: FormData,
): Promise<WebhookActionState> {
  const user = await signedIn('/dashboard/settings');
  const id = String(formData.get('webhookId') ?? '');
  if (!z.uuid().safeParse(id).success) return { error: 'Invalid webhook endpoint.' };

  const newSecret = generateWebhookSecret();
  const updated = await sql`
    update maker_webhooks
    set secret = ${newSecret}, updated_at = now()
    where id = ${id}::uuid and user_id = ${user.id}::uuid
    returning label
  `;
  if (!updated[0]) return { error: 'Webhook endpoint not found.' };

  revalidatePath('/dashboard/settings');
  return {
    success: 'Signing secret rotated.',
    revealedSecret: newSecret,
    revealedLabel: String(updated[0].label),
  };
}

export async function sendTestWebhookAction(
  _prev: WebhookActionState,
  formData: FormData,
): Promise<WebhookActionState> {
  const user = await signedIn('/dashboard/settings');
  const id = String(formData.get('webhookId') ?? '');
  if (!z.uuid().safeParse(id).success) return { error: 'Invalid webhook endpoint.' };

  const now = Date.now();
  for (const [key, at] of pingCooldown) {
    if (now - at > 10_000) pingCooldown.delete(key);
  }
  if (pingCooldown.has(id)) {
    return { error: 'Wait 10 seconds between test pings for this endpoint.' };
  }
  pingCooldown.set(id, now);

  const result = await sendTestWebhook(user.id, id);
  revalidatePath('/dashboard/settings');

  if (!result.ok) {
    return { error: result.error ?? `Test ping failed (HTTP ${result.status ?? 'error'}).` };
  }
  return { success: `Test ping delivered (HTTP ${result.status} in ${result.latencyMs}ms).` };
}

export async function toggleWebhookAction(formData: FormData): Promise<void> {
  const user = await signedIn('/dashboard/settings');
  const id = String(formData.get('webhookId') ?? '');
  if (!z.uuid().safeParse(id).success) return;

  await sql`
    update maker_webhooks
    set enabled = not enabled, updated_at = now()
    where id = ${id}::uuid and user_id = ${user.id}::uuid
  `;
  revalidatePath('/dashboard/settings');
}

export async function deleteWebhookAction(formData: FormData): Promise<void> {
  const user = await signedIn('/dashboard/settings');
  const id = String(formData.get('webhookId') ?? '');
  if (!z.uuid().safeParse(id).success) return;

  await sql`
    delete from maker_webhooks
    where id = ${id}::uuid and user_id = ${user.id}::uuid
  `;
  revalidatePath('/dashboard/settings');
}
