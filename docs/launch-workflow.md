# Launch submission and review

- `/dashboard/products/new` creates a draft or submits a product for review.
- A submission redirects to `/dashboard/products/<id>/status`. Only its maker can open this page. It shows progress, the saved listing and images, and reviewer feedback.
- `/dashboard/products` links to the status page and editor. Editing and submitting again returns a product to review and preserves previous reviewer feedback.
- `/admin` lists pending submissions, published products and listings that need changes. It supports search and pagination.
- `/admin/products/<id>` shows the full submission and moderation controls. Approval publishes a weekly launch. Requesting changes requires a reason of at least 10 characters and keeps the listing private.
- A decision atomically updates the product, saves feedback, creates the weekly launch when approved, and adds an in-app maker notification. Only pending submissions can transition, preventing duplicate decisions.
- Public product pages and public image endpoints hide pending, rejected and draft listings.

## Administrator access

Existing authorization uses an authenticated user with `role = admin`, or an email listed in the server's `ADMIN_EMAILS` setting. Makers cannot grant themselves access through the application. An authorized site owner must configure access. Changing the local setting requires restarting the local server and does not configure the deployed server.

## Verification

Run `npx tsc --noEmit` and `npx tsx --test --test-concurrency=1 tests/*.test.ts`.

`npx tsx scripts/verify-launch-workflow.ts <test-product-id>` checks a clearly labeled, pending “Launch workflow test” product and its saved media, categories and search metadata. It exercises moderation with a nonexistent ID, so it does not approve or reject a real submission. A signed-in admin is still required to verify an actual decision through the browser.

## Maker approval timeline — 2026-10-25

The maker-only status page now renders SubmissionProgress, a shadcn card with a connected vertical timeline: listing saved, team review, public launch. Actual product status determines complete/current/upcoming/needs-changes/rejected states. The saved date uses product.createdAt; review dates appear only when the stored moderation decision matches the current outcome. No reviewer counts, reviewer identities or approval estimates are invented. Existing owner checks, reviewer feedback, edit/resubmit actions and the post-submit redirect are preserved.

A development-only `/dev/approval-status` preview uses explicitly labelled sample data and supports all five states. It returns not found in production and does not write products or moderation records. The current maker account had no submitted products, so visual QA used this preview rather than creating one.

Validation: TypeScript and four moderation tests pass. Browser checks confirm all five state presentations, appropriate live/blocked labels, saved/review date display, and no horizontal overflow at 390px.
