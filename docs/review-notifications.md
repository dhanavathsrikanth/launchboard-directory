# Product review notifications

A draft creates no alerts. Submitting or resubmitting commits admin in-app notifications and email outbox entries in the same transaction as the listing. Recipients are signed-up admins with an `admin` role or an address in `ADMIN_EMAILS`; allowlisted addresses can also receive email before signing up. Each alert links to `/admin/products/<id>`. Signing in from that URL returns to the exact review page, which enforces admin access.

Admins can approve and publish, request changes, or reject. Rejection and changes require 10–1,000 characters of feedback. All three decisions save an in-app notification containing the outcome and any reason, plus a transactional email for the maker. Only approval publishes a listing. Concurrent/repeated reviews cannot duplicate the decision, notification, or email. Makers can read the reason and edit/resubmit from their status page.

## Setup

1. Apply the Drizzle migration with `npm run db:migrate`. Migration `0005_review_notifications` adds the `changes_requested` state and `email_outbox` table. Test it on an isolated Neon branch first.
2. Configure `ADMIN_EMAILS`, `RESEND_API_KEY`, `EMAIL_FROM` (a verified sender, e.g. `Launchboard <reviews@yourdomain.com>`), and `NEXT_PUBLIC_SITE_URL` (the externally reachable app origin). Do not use a localhost origin for production email links. Restart/redeploy after changing environment variables.
3. Set `REVIEW_EMAIL_JOB_SECRET` to a random secret and configure the deployment scheduler to POST `/api/internal/review-emails` every minute with `Authorization: Bearer <secret>`. The endpoint refuses unauthenticated requests. No scheduler is provisioned automatically.

The app attempts delivery after submissions and decisions, and when an admin opens the moderation queue. The scheduled endpoint handles retries when nobody visits. Missing configuration leaves emails pending without blocking submission or moderation. The admin panel shows configuration and pending/sent/failed counts. “Sent” means the provider accepted the message; it does not guarantee inbox delivery.

## Reliability and operations

Workers claim one row at a time with `FOR UPDATE SKIP LOCKED` and a two-minute lease. Each message has a stable Resend idempotency key, recipient, subject, body, and sender (frozen on first attempt). Transient failures retry with exponential backoff; permanent provider errors are marked failed. API requests time out after ten seconds. Automatic retries stop after eight attempts or 23 hours after the first attempt to stay within the provider's 24-hour idempotency window.

Inspect `email_outbox.last_error`, `attempts`, and `provider_id` for failures. Before manually replaying an old or failed message, check the provider's logs to avoid sending duplicates after the idempotency window. Set up Resend delivery/bounce monitoring for production operations; the outbox tracks submission to the provider, not subsequent delivery events.

Run unit tests with `npx tsx --test tests/moderation.test.ts tests/review-notifications.test.ts`. Run `scripts/verify-review-notifications.ts` against a dedicated Neon test branch with `REVIEW_TEST_DATABASE_URL`; it creates test records on that branch and never calls the email provider.
