# Shared UI rollout — 25 October 2026

The public site and maker workspace now share shadcn primitives and the existing Launchboard slate, white and blue theme. Updates apply through shared page families rather than independent copies of each URL.

## Coverage

| Surface | Shared improvements |
| --- | --- |
| Site navigation | Search Dialog, account DropdownMenu, mobile Sheet, avatar fallback, keyboard focus restoration |
| Catalog and discovery | Breadcrumbs, page headings, cards, icon link rows, stat grids, tables, filters, empty states |
| Products and reviews | Existing detail page, screenshot Carousel, Share Button, section navigation, information table above reviews, review form and voting controls |
| Tools | All 73 tools inherit headings, form controls, action states, result tables and responsive workbench styling |
| Maker workspace | Dashboard cards, analytics tables, product forms, profile fields, settings switches and submission timeline |
| Resources | FAQ Accordions, forms, blog headings, pricing actions and consistent content spacing |
| Authentication | Shared Input, Label and Button primitives in existing authentication flows |
| Loading and recovery | Root Skeleton loading, error retry and empty-state not-found screen |

The separate admin UI already has its own component system. This rollout scopes public/maker styling to avoid overriding that work. Existing legal text, authentication, database actions and moderation behavior are preserved.

## Component sources

- shadcn/ui primitives live in `components/ui`; semantic colors are mapped in `app/ui-theme.css` and page-family styles in `app/site-ui.css`.
- Empty State by serafimcloud: https://21st.dev/@serafimcloud/components/empty-state. Adapted its stacked-icon layout to the site's existing empty-state API and shadcn components.
- Default Carousel: https://21st.dev/@shadcnui-blocks/components/carousel-01. Previously adapted for real product screenshots and accessible fullscreen viewing.
- Share Button: https://21st.dev/@reuno-ui/components/share-button. Previously adapted for canonical URLs, keyboard controls and clipboard feedback.
- Tabs Subtle source was unavailable under the 21st retrieval quota; section navigation is independently authored with Motion. No unavailable source is represented as incorporated.

## Validation

- TypeScript: `npx tsc --noEmit` passed.
- Tests: `npx tsx --test --test-concurrency=1 tests/*.test.ts` — 80 passed, zero failed.
- Route sweep: 227 URLs checked, zero outstanding failures. Includes 74 tools URLs (index plus 73 tools), 65 product URLs, 19 directories URLs, 17 category URLs, nine workspace entry points and other public discovery/resource pages. Full results: `ui-route-audit.json`.
- The read-only route sweep verifies HTTP responses, rendered headings, streamed sign-in redirects and Next error markers. Workspace redirects are expected for anonymous requests. It does not authenticate or exercise every route's actions.
- Browser checks: representative desktop/mobile layouts, 390px overflow checks, search dismissal/focus restoration, mobile navigation, account menu, word-counter result generation, settings controls and FAQ expansion. Earlier product checks cover carousel navigation, sharing and dialog focus restoration.

This is a shared-template rollout with route-level checks and representative visual checks. It is not an individual screenshot audit of all 227 URLs. No deployment or publication was performed.

## Repeat the route sweep

Run `node scripts/audit-ui-routes.mjs` with the development server on port 3003. It resumes successful checks from the report and retries failures. Set `UI_AUDIT_REPORT` to a fresh report path for a full new sweep, and `UI_AUDIT_BASE` to change the server address.
