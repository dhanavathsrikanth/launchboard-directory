# Dashboard comparison and implementation

Reviewed ScrollLaunch in the signed-in Chrome session on 22 October 2026. Inspected the dashboard, products, analytics, streaks, profile, settings, notifications, directory submissions and new-launch page. The reference account had no products, orders or notifications, so populated reference states and payment flows were not tested. No reference account content was changed.

## What changed

| Page | Observed reference content | Launchboard implementation |
| --- | --- | --- |
| Dashboard | Profile completeness, quick access, maker resource | Real product status counts, six-field profile checklist, launch readiness, six action cards, live streak count, launch resources |
| Products | Submission action and empty state | All/draft/review/live/needs-changes filters, search, status guide, edit/continue actions, live listing and badge links |
| New launch | URL-assisted listing, essentials, media, paid bundles, advanced fields, draft action | Real website metadata import, editable preview, field counts, optional detail/discovery sections, private draft creation and resaving, review submission |
| Analytics | Upvotes, views, clicks, live products and empty state | 7/14/30-day filters, owned-product selection, zero-filled daily views/click chart and accessible table, click rate, all-time feedback columns, CSV export |
| Streaks | UTC goals, countdown, milestone perks | Live UTC countdown, progress toward both goals, 28-day completion calendar, six persistent activity achievements and clear reset rules |
| Profile | Picture upload, public preview, personal/social fields | Live full preview, completeness, bounded picture upload/crop or image URL, field counts, X-handle normalization, verified social URL shapes, save feedback |
| Settings | Email switches, account/session facts, deletion action | Persisted preferences, real account/profile facts, sign-out, account data request link; existing email-delivery limitation remains visible |
| Notifications | Empty inbox | All/unread views, unread count, dated activity rows, mark-all-read and useful empty states |
| Directory submissions | Paid packages and checkout links | Real request plans, selected-plan form, own request IDs/dates/status, catalog links, scope/pricing review before payment |
| Sidebar | Six workspace links and notification shortcut | Added directory submissions; active state for main and nested product routes; matching mobile menu |

## Boundaries

Paid checkout, commercial discount codes, automatic account deletion, email delivery and AI-generated listing copy are not added by this change. Metadata import reads the public website; it does not claim to generate copy with AI. Milestones are activity achievements, not promises of paid benefits. Directory requests require the team to confirm availability, scope and price. The earlier all-approved-listings dofollow policy stays in place.

All reads and writes remain scoped to the authenticated maker. Drafts, review submissions and private workspace pages remain protected. Public approved listings remain index/follow and include their official website backlink.

## Verification

- Production build and TypeScript passed.
- 56 regression tests passed, including UTC date filling, profile validation/upload bounds, social URLs, spreadsheet-safe CSV and incomplete draft validation.
- 13 HTTP/database checks passed for authentication and draft privacy while the QA fixture existed.
- All eight workspace child pages loaded in signed-in Chrome, with page-specific titles and correct sidebar state. Dashboard overview was also inspected separately.
- Nine workspace views checked at 390 px; no horizontal document overflow. Mobile menu and workspace navigation exercised.
- Website import populated Example Domain and its URL from the real page.
- Temporary private draft created, reopened, edited and resaved. Database persistence, public 404, badge 404 and sitemap exclusion checked. The single test draft was removed afterwards using its exact ID, name, status and test description.
- Analytics seven-day filter and CSV contents verified, including the temporary private product row.
- Pro directory plan selection populated the request form. No service request, payment, public comment or upvote was submitted.
- Live profile name/headline/completeness preview verified without saving fake profile details.
- Picture-upload automation was blocked by the Chrome extension's file-access setting. The setting was left unchanged; upload bounds and accepted image formats were covered by unit tests. Manual end-to-end picture upload still needs verification.

Evidence: dashboard-reference.json, dashboard-local-before.json, dashboard-local-after.json, dashboard-mobile.json and dashboard-verification.json. Account email addresses in snapshot artifacts were redacted.

Run `node --import tsx --test tests/*.test.ts` for regression tests. Run `node --import tsx scripts/verify-workspace.ts` against the local server for authentication and unpublished-page checks. WORKSPACE_QA_PRODUCT_ID optionally checks a deliberately created private fixture named Launchboard dashboard QA draft; the audit fixture has already been removed.
