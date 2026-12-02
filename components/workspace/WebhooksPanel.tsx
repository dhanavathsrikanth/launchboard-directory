'use client';

import { useActionState, useState } from 'react';
import { Check, Copy, KeyRound, Pause, Play, Send, ShieldCheck, Trash2, Webhook } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  createWebhookAction,
  deleteWebhookAction,
  rotateWebhookSecretAction,
  sendTestWebhookAction,
  toggleWebhookAction,
  type WebhookActionState,
} from '@/lib/actions/webhooks';
import { WEBHOOK_EVENTS } from '@/lib/webhook-events';
import type { MaskedWebhookItem, WebhookDeliveryLogItem } from '@/lib/webhook-outbox';

interface Props {
  webhooks: MaskedWebhookItem[];
  deliveries: WebhookDeliveryLogItem[];
}

function SecretOnceBanner({
  secret,
  label,
}: {
  secret: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copySecret() {
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure in restricted browsers.
    }
  }

  return (
    <div
      role="status"
      className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="inline-flex items-center gap-1.5 font-medium">
          <KeyRound className="size-3.5" />
          Signing secret for {label || 'webhook'} (shown once)
        </strong>
        <Button type="button" variant="outline" size="sm" onClick={copySecret} className="h-7 bg-white text-[11px]">
          {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
          {copied ? 'Copied' : 'Copy secret'}
        </Button>
      </div>
      <code className="mt-2 block overflow-x-auto rounded-md border border-amber-200 bg-white px-3 py-2 font-mono text-[11px] text-gray-900">
        {secret}
      </code>
      <p className="mt-2 text-[11px] text-amber-900/80">
        Store this HMAC-SHA256 secret safely. Verify incoming requests using the <code>X-Launchboard-Signature</code> header (<code>t=unix,v1=hmac</code>).
      </p>
    </div>
  );
}

function WebhookCard({ hook }: { hook: MaskedWebhookItem }) {
  const [pingState, pingAction, pingPending] = useActionState(sendTestWebhookAction, null);
  const [rotateState, rotateAction, rotatePending] = useActionState(rotateWebhookSecretAction, null);

  let displayHost = hook.url;
  try {
    const u = new URL(hook.url);
    displayHost = `${u.hostname}${u.pathname.slice(0, 24)}${u.pathname.length > 24 ? '…' : ''}`;
  } catch {
    // Keep truncated url.
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      {rotateState?.revealedSecret && (
        <SecretOnceBanner secret={rotateState.revealedSecret} label={rotateState.revealedLabel} />
      )}
      {(pingState?.error || pingState?.success || rotateState?.error) && (
        <p
          role={pingState?.error || rotateState?.error ? 'alert' : 'status'}
          className={`mb-3 rounded-lg border px-3 py-2 text-xs ${
            pingState?.error || rotateState?.error
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {pingState?.error ?? rotateState?.error ?? pingState?.success}
        </p>
      )}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <strong className="text-sm font-medium text-gray-900">{hook.label}</strong>
            <Badge variant="outline" className="text-[10px] uppercase">
              {hook.kind}
            </Badge>
            <Badge
              variant="outline"
              className={
                hook.enabled
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 text-[10px]'
                  : 'border-gray-200 bg-gray-100 text-gray-600 text-[10px]'
              }
            >
              {hook.enabled ? 'Active' : 'Paused'}
            </Badge>
          </div>
          <p className="font-mono text-[11px] text-gray-500">
            {displayHost} · Secret <span className="text-gray-700">{hook.maskedSecret}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <form action={pingAction}>
            <input type="hidden" name="webhookId" value={hook.id} />
            <Button type="submit" variant="outline" size="sm" disabled={pingPending} className="h-8 text-xs">
              <Send className="size-3" />
              {pingPending ? 'Pinging…' : 'Send test ping'}
            </Button>
          </form>

          <form action={rotateAction}>
            <input type="hidden" name="webhookId" value={hook.id} />
            <Button type="submit" variant="outline" size="sm" disabled={rotatePending} className="h-8 text-xs">
              <KeyRound className="size-3" />
              {rotatePending ? 'Rotating…' : 'Rotate secret'}
            </Button>
          </form>

          <form action={toggleWebhookAction}>
            <input type="hidden" name="webhookId" value={hook.id} />
            <Button type="submit" variant="outline" size="sm" className="h-8 text-xs">
              {hook.enabled ? <Pause className="size-3" /> : <Play className="size-3" />}
              {hook.enabled ? 'Pause' : 'Enable'}
            </Button>
          </form>

          <form action={deleteWebhookAction}>
            <input type="hidden" name="webhookId" value={hook.id} />
            <Button
              type="submit"
              variant="outline"
              size="sm"
              className="h-8 text-xs text-rose-700 hover:bg-rose-50 hover:text-rose-800"
              aria-label={`Delete ${hook.label}`}
            >
              <Trash2 className="size-3" />
            </Button>
          </form>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {hook.events.map((ev) => (
          <span
            key={ev}
            className="rounded-md border border-gray-200 bg-gray-50 px-2 py-0.5 font-mono text-[10px] text-gray-600"
          >
            {ev}
          </span>
        ))}
      </div>
    </div>
  );
}

export function WebhooksPanel({ webhooks, deliveries }: Props) {
  const [createState, createAction, creating] = useActionState<WebhookActionState, FormData>(
    createWebhookAction,
    null,
  );

  return (
    <div className="workspace-inset space-y-6 py-5">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50/70 p-4">
        <div className="space-y-1 text-xs text-gray-600">
          <p className="font-medium text-gray-900">
            Slack Block Kit, Discord Embeds, or HMAC-signed JSON
          </p>
          <p>
            Paste a Slack incoming webhook, Discord webhook URL, or any public HTTPS endpoint. Every payload is verified with DNS-pinned SSRF protection and signed via <code>X-Launchboard-Signature</code>.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800">
          <ShieldCheck className="size-3.5" />
          SSRF-safe HTTPS
        </span>
      </div>

      {createState?.revealedSecret && (
        <SecretOnceBanner secret={createState.revealedSecret} label={createState.revealedLabel} />
      )}
      {createState?.error && (
        <p role="alert" className="form-error">
          {createState.error}
        </p>
      )}
      {createState?.success && !createState.revealedSecret && (
        <p role="status" className="form-success">
          {createState.success}
        </p>
      )}

      {webhooks.length > 0 && (
        <div className="space-y-3">
          {webhooks.map((hook) => (
            <WebhookCard key={hook.id} hook={hook} />
          ))}
        </div>
      )}

      {webhooks.length < 3 && (
        <form action={createAction} className="space-y-4 rounded-xl border border-dashed border-gray-300 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-gray-900">
            <Webhook className="size-3.5 text-gray-500" />
            Add webhook endpoint ({webhooks.length}/3)
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-gray-700">Label</span>
              <Input name="label" placeholder="Slack #launches" maxLength={60} required />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-gray-700">HTTPS endpoint URL</span>
              <Input
                name="url"
                type="url"
                placeholder="https://hooks.slack.com/services/..."
                maxLength={500}
                required
              />
            </label>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-xs font-medium text-gray-700">Subscribed events</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {WEBHOOK_EVENTS.map((ev) => (
                <label
                  key={ev.key}
                  className="flex cursor-pointer items-start gap-2 rounded-lg border border-gray-200 p-2.5 text-xs hover:bg-gray-50"
                >
                  <input
                    type="checkbox"
                    name="events"
                    value={ev.key}
                    defaultChecked={['review.created', 'deliverable.live', 'digest.weekly'].includes(ev.key)}
                    className="mt-0.5"
                  />
                  <span>
                    <strong className="block text-gray-900">{ev.label}</strong>
                    <small className="block text-[11px] text-gray-500">{ev.description}</small>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <Button type="submit" className="button-primary" disabled={creating}>
            {creating ? 'Creating…' : 'Create webhook endpoint'}
          </Button>
        </form>
      )}

      <div>
        <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-gray-500">
          Recent delivery log (last 20)
        </h3>
        {deliveries.length ? (
          <div className="table-scroll">
            <Table className="data-table">
              <TableHeader>
                <TableRow>
                  <TableHead>Endpoint</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Response</TableHead>
                  <TableHead>Time (UTC)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {deliveries.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell>
                      <span className="font-medium text-gray-900">{d.webhookLabel}</span>
                      <small className="ml-1.5 uppercase text-gray-400">{d.webhookKind}</small>
                    </TableCell>
                    <TableCell className="font-mono text-[11px]">{d.eventType}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          d.status === 'sent'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800 text-[10px]'
                            : d.status === 'failed'
                              ? 'border-rose-200 bg-rose-50 text-rose-800 text-[10px]'
                              : 'border-amber-200 bg-amber-50 text-amber-800 text-[10px]'
                        }
                      >
                        {d.status} ({d.attempts}/5)
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs">
                      {d.responseStatus ? `HTTP ${d.responseStatus}` : d.lastError ?? 'Queued'}
                      {d.latencyMs !== null && <span className="ml-1.5 text-gray-400">{d.latencyMs}ms</span>}
                      {d.responseStatus && d.lastError && (
                        <small className="block text-rose-700">{d.lastError}</small>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-gray-500">
                      {new Date(d.sentAt ?? d.createdAt).toISOString().slice(0, 19).replace('T', ' ')}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <p className="muted rounded-lg border border-gray-200 bg-gray-50 p-4 text-xs">
            No webhook deliveries yet. Add an endpoint and click <strong>Send test ping</strong> to verify it live.
          </p>
        )}
      </div>
    </div>
  );
}
