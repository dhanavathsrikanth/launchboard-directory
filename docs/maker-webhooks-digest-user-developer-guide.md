# Maker Webhooks, Real-Time Alerts & Weekly ROI Digest (Feature 5): Value Guide & How to Verify It Working

This guide explains **how Feature 5 helps both product developers/submitters and end-users**, and gives a **step-by-step walkthrough** to test and verify every piece locally.

---

## 1. How Feature 5 Helps Both Sides

### For Product Developers & Submitters
Previously, `/dashboard/settings` stored notification toggles (`updates`, `digest`, `rankings`, etc.) that were never enforced, new reviews never triggered alerts, and no developer webhooks or private weekly ROI digests existed. Feature 5 closes the feedback loop:
- **Zero-lag event alerts where teams work (`/dashboard/settings#webhooks`):** Paste a Slack incoming webhook (`https://hooks.slack.com/...`), Discord webhook (`https://discord.com/api/webhooks/...`), or custom HTTPS endpoint (`JSON` + `X-Launchboard-Signature`). Up to 3 endpoints per maker.
- **Six actionable launch signals:**
  - `review.created` — new star rating & review excerpt (also adds an in-app notification + queues email if `updates` is enabled).
  - `comment.created` — new product question, reply, or discussion post.
  - `ai.spike` — fired at most once per product per UTC day when live AI retrievals + MCP/API reads cross `>= 5` hits in a day.
  - `launch.rank_finalized` — weekly board closes and your immutable rank + SVG badge + Launch Kit are ready.
  - `deliverable.live` — a managed or DIY directory backlink is verified live.
  - `digest.weekly` — Monday UTC summary of 7-day views, clicks, top surface, AI/MCP discovery, and verified backlinks.
- **Weekly Maker ROI Digest (`/dashboard/settings#digest-preview`):** Combines human traffic, surface attribution (Feature 2), AI visibility & Readiness score (Feature 1), finalized rank (Feature 3), and newly verified backlinks (Feature 4) into a concise plain-text email + optional webhook card, deduplicated per ISO week via `maker_digest_log`.
- **HMAC & SSRF security built in:** Every endpoint is checked with `publicHost()` on creation AND immediately before each outbound TLS connection (DNS-pinned to prevent DNS rebinding), with `X-Launchboard-Signature: t=<unix>,v1=<hmac_sha256>`.

### For End-Users & Community Evaluators
- **Faster maker replies:** When a reviewer asks a question or posts a review (`submitReview`, `publishDiscussion`, `addComment`), the maker gets an immediate in-app bell notification, Slack/Discord ping, or email, leading to quicker answers and product clarifications.
- **No spam loops:** Debounce keys (`maker_event_dedup`) and ISO-week idempotency (`maker_digest_log`) prevent duplicate notifications, while respecting opt-out toggles saved in `/dashboard/settings`.

---

## 2. Key Files & Architecture

| Component | Purpose |
| --- | --- |
| `lib/db/schema.ts` & `drizzle/0010_maker_webhooks_digest.sql` | Adds `maker_webhooks`, `webhook_outbox`, `maker_digest_log`, and `maker_event_dedup`. |
| `lib/webhooks.ts` | Pure URL validator (`parseWebhookUrl`), Slack/Discord/JSON auto-detector (`detectWebhookKind`), payload formatters (`formatWebhookBody`), and HMAC signer/verifier (`signWebhookPayload`, `verifyWebhookSignature`). |
| `lib/maker-digest.ts` & `lib/maker-digest-db.ts` | Pure plain-text ROI digest formatter + 7-day DB aggregator and ISO-week idempotent worker (`enqueueWeeklyMakerDigests`). |
| `lib/webhook-outbox.ts` | Durable `FOR UPDATE SKIP LOCKED` lease dispatcher (`dispatchWebhooks`), DNS-pinned SSRF-safe HTTP POST sender (`deliverWebhookOnce`), `enqueueMakerEvent`, `enqueueMakerEmail`, and `notifyAiSpikeIfCrossed`. |
| `app/api/internal/webhooks/route.ts` & `app/api/internal/maker-digest/route.ts` | Bearer-protected cron/scheduler endpoints (`MAKER_DIGEST_JOB_SECRET` or `REVIEW_EMAIL_JOB_SECRET`). |
| `lib/actions/webhooks.ts` & `components/workspace/WebhooksPanel.tsx` | Settings UI for creating endpoints, copying one-time `whsec_...` secrets, sending test pings, rotating secrets, and viewing the last 20 deliveries. |

---

## 3. Verifying HMAC Signatures in Your Receiver

Custom JSON endpoints receive `X-Launchboard-Signature: t=<unix_seconds>,v1=<hex_hmac_sha256>`:

```ts
import { verifyWebhookSignature } from '@/lib/webhooks';

const valid = verifyWebhookSignature(
  process.env.LAUNCHBOARD_WEBHOOK_SECRET!,
  request.headers.get('x-launchboard-signature'),
  rawBodyText,
);
```

---

## 4. How to Test & Verify It Locally

1. **Automated Unit Tests & Database Check**
   ```bash
   cd scrolllaunch-clone
   npm test
   npm run typecheck
   npx tsx scripts/verify-alerts-webhooks.ts
   ```
   Expected:
   - `npm test` passes **121 / 121** tests (including HMAC signing/verification, Slack Block Kit & Discord embed formatting, private IP / localhost SSRF rejection, and plain-text digest formatting).
   - `verify-alerts-webhooks.ts` confirms `maker_webhooks`, `webhook_outbox`, `maker_digest_log`, and `maker_event_dedup` are reachable in Neon.

2. **Interactive Settings UI (`/dashboard/settings`)**
   - Sign in as a maker and visit `/dashboard/settings`.
   - Under **Developer webhooks**, create a webhook using a public HTTPS endpoint (for example a temporary `webhook.site` URL or your Slack/Discord webhook URL).
   - Confirm the one-time **Signing secret (`whsec_...`)** banner appears immediately after creation and is masked as `whsec_...xxxx` afterward.
   - Click **Send test ping** and confirm the delivery log records `sent (1/5)`, HTTP `2xx`, and latency in milliseconds.
   - Scroll to **Weekly ROI digest preview** to inspect your live 7-day plain-text summary (views, clicks, AI & MCP reads, readiness score, reviews/comments, and live links).

3. **Real-Time Event Triggers**
   - Post a review on `/products/<slug>/reviews` or a discussion reply on `/products/<slug>` from a non-maker account -> verify the product maker sees a new row in `/dashboard/notifications` and a corresponding `review.created` / `comment.created` entry in the webhook delivery log.
   - Trigger the internal weekly digest worker:
     ```bash
     curl -X POST http://localhost:3003/api/internal/maker-digest \
       -H "Authorization: Bearer $REVIEW_EMAIL_JOB_SECRET"
     ```
     Calling it twice in the same ISO week processes each maker only once thanks to `maker_digest_log (user_id, week_key)`.
