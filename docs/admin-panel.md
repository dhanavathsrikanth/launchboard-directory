# Admin workspace

The admin area uses an independent, responsive shadcn/ui sidebar and content layout. Public directory pages keep their existing shell. Every admin page and mutation checks the current account's admin access.

## Pages

- `/admin`: live submission counts, the oldest waiting product, a short review queue, recent decisions, a status distribution, and email queue health.
- `/admin/products`: status tabs, product/maker search, sorting by oldest/newest/name, server pagination, and product action menus. Drafts are excluded.
- `/admin/products/[id]`: product facts, description, screenshot enlargement dialogs, extra listing details, and the review form. At desktop widths, the decision panel stays visible beside the product. Mobile uses one column.
- `/admin/notifications`: the signed-in admin's notifications, unread filtering, mark-all-read, and opening a notification while marking it read.
- `/admin/email`: queued/accepted/failed counts, status filtering, pagination, and a message details sheet. No retry control is exposed that could duplicate old messages.

Approving, rejecting, and requesting changes each open an accessible confirmation dialog. Rejecting and requesting changes require at least ten characters of feedback. The existing guarded moderation write still saves the status, maker feedback, in-app notification, and email outbox entry together. Decisions return to the queue with confirmation feedback.

Email sending remains on hold until sender/domain setup is completed. The interface reflects that state without blocking in-app notifications or moderation.

## Components

The workspace uses shadcn Sidebar, Sheet, Breadcrumb, Avatar, Card, Table, Tabs, Select, Input, Textarea, Label, Button, Badge, Dropdown Menu, Alert, Alert Dialog, Dialog, Accordion, Aspect Ratio, Pagination, Empty, Scroll Area, Separator, Skeleton, and Sonner feedback. Shared components that were already installed were preserved.

## Verification

Run `npx tsx --test tests/*.test.ts` and `npm run build`.

Browser moderation checks use the separate Neon review test branch. `scripts/prepare-admin-ui-check.ts` creates clearly labeled pending fixtures there and saves their IDs in an ignored `.env.admin-ui-check.local` file. Start a preview with that branch's `DATABASE_URL` and a separate `LAUNCHBOARD_DIST_DIR`; sign in with an admin already present on the branch. Exercise approve/request-changes/reject, then run `npx tsx scripts/verify-admin-ui-check.ts` to verify the results. These scripts do not send email or change production listings.
