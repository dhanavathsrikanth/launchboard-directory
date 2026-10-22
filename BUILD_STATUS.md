# Directory implementation

Reference: the open, signed-in ScrollLaunch browser session. Page observations are saved in `../_ref/audit/`.

## Implemented page families

- Three-column desktop shell, responsive navigation, search, active workspace links, promoted card, community highlights, and full footer.
- Weekly homepage and archives, full product catalog with sort/date/category/platform/pricing filters, top and recent lists, upcoming view, comparison index and detail.
- Categories, tags, technologies, platforms, alternatives, public maker profiles, countries, community streaks, and platform stats. Taxonomy and maker pages use this app’s data; empty catalogs show an explicit empty state.
- Google authentication and local session completion, dashboard onboarding, profile editor, product manager, analytics, notification preferences, notifications, daily streak progress, and placement request history.
- Product drafts, submission, moderation, owner edits, richer metadata, screenshot URLs, product discussions, voting, reviews, view tracking, and website click event support.
- Directory catalog and detail pages, dated DR leaderboard, newsletter subscription capture, RSS / Atom / JSON feeds, weekly SVG embed, six original journal articles, FAQ, pricing, partner applications, and resource pages.
- 73 utility routes: text and metadata generators, converters, sitemap utilities, QR / favicon / OG-image export, launch checklist, and public website checks.
- Public REST routes under `/v1`, JSON-RPC MCP tools under `/api/mcp`, discovery documents, AI snapshot, product Markdown, OpenAPI, and a local catalog CLI.

## External services and intentional limits

- Payment processing is not connected. Paid-placement forms save requests; they never claim a payment, reservation, or purchase succeeded.
- Newsletter subscriptions and preferences are stored. Automated outbound email is not connected.
- Live Ahrefs DR requires a provider integration. The 17 directory entries use clearly labelled reference scores observed on October 21, 2026; they are not live lookups or a copy of the source’s 1,018-row database.
- PageSpeed depends on Google quota and can use `PAGESPEED_API_KEY`. WHOIS uses RDAP; DNS checks use actual DNS responses.
- IndexNow verifies public key files; submission is disabled. The SSL checker verifies TLS and reports certificate metadata and expiry using a fresh TLS session.
- Product media accepts URLs. Upload storage and AI form prefill are not connected.
- Streaks record real engagement; paid reward codes and affiliate commission tracking are not implemented.
- This is a reconstruction of the observed page families for Launchboard, not a claim of complete parity with every source feature or private administrative page.

## Verification

Completed checks: production compilation and TypeScript passed; 127/127 public route examples passed; 16/16 utility tests passed; the disposable-data integration test passed and cleaned up its listing. Browser checks also confirmed profile and preference persistence, UTM output, and QR PNG generation. Responsive testing found and corrected an outer-wrapper width issue that clipped mobile vote controls.

- `node --import tsx --test tests/local-tools.test.ts`: 16 tests.
- `node node_modules/typescript/bin/tsc --noEmit`: full typecheck.
- `node scripts/verify-routes.mjs`: visits 127 public route examples, including every utility page; writes `route-verification.json`.
- Browser checks covered authenticated dashboard rendering, profile save / reload, and creating a draft in the product manager. Google login, sign-out, session reload, protected access, and persistent upvote toggling were tested in the preceding auth pass.
- `scripts/verify-data.ts` verifies owner-edit transactions, categories and metadata, rejection of another maker’s edit, and moderation of the disposable browser-created draft, then removes that test listing.

## Low-memory Windows development

This machine ran short of available memory during concurrent compilation and browser checks. The config limits Next.js to one worker. An isolated build directory avoids interference from another dev instance:

```powershell
$env:LAUNCHBOARD_DIST_DIR='.next-launchboard-dev'
$env:NODE_OPTIONS='--max-old-space-size=1024 --max-semi-space-size=4'
npm run dev -- --webpack
```

Run compilation and browser/route checks sequentially on memory-constrained machines. Keep production builds in a separate `LAUNCHBOARD_DIST_DIR` when running a server.

## Tool quality pass — 22 October 2026

All 73 source tool pages were reviewed, and all 73 local tool pages were exercised with sample inputs. 70 produced results; two Ahrefs tools remain unavailable, and Google PageSpeed returned a quota error. 35 focused regression tests pass. The shared UI now uses metric cards, tables, grouped suggestions, file downloads, raw-data disclosures and example inputs. Asset tools have live previews, multiple PNG sizes and responsive controls. See TOOL_AUDIT.md for per-tool scopes and remaining parity gaps; a successful sample is not a claim of complete source parity.

## SEO and answer discovery release — 22 October 2026

Implemented page-specific metadata, approved-only sitemap (171 URLs), robots and environment indexing controls, visible answers/FAQs, matched structured data, richer original guides, canonical Markdown and followed website links on every approved canonical listing. Paid promotional surfaces remain qualified. All 31 approved product pages passed backlink/schema/canonical checks in a 45/45 read-only integration pass. 43 regression tests and the production build passed. See SEO_RELEASE.md for production origin and search verification configuration.

## Public indexing and return-link badges — 22 October 2026

This supersedes the earlier environment indexing controls. All public pages now declare index, follow, including filtered catalog pages, empty reviews and tools requiring external providers. Private account/auth/admin pages remain protected. The sitemap now contains 210 public URLs. Ordinary approved listing links are followed for both free and premium products; actual advertisement links remain qualified.

Approved product pages and owner edit screens now provide copyable attribution badge HTML and a source-HTML backlink checker. Makers publish the badge on their own sites to create the return link. Checks use the existing public HTTPS fetch protection and enforce a per-listing cooldown. Badge/check endpoints reject unpublished listings.

Production build passed, 49 regression tests passed, and 57 live read-only checks passed. Chrome confirmed the badge UI and copy action. See SEO_RELEASE.md and seo-verification.json.

## Workspace sidebar and dashboard pass — 22 October 2026

Compared all ScrollLaunch workspace sidebar pages, notifications, directory requests and new launch in Chrome. Expanded Launchboard's dashboard, product manager, analytics, streaks, profile, settings, notifications and directory requests. Added live website metadata import, draft resaving, profile picture input/preview, analytics filters/CSV, activity calendar and directory request plan selection. Added directory submissions and nested product active states to navigation.

Production build and 56 regression tests passed. Signed-in desktop review, nine mobile views at 390 px, website import, draft lifecycle, CSV export and plan selection were verified. 13 authentication/private-draft checks passed. The temporary QA draft was removed. Picture-upload automation requires the Chrome extension file-access setting; it was left unchanged. Commercial checkout and email delivery remain outside this release. See DASHBOARD_AUDIT.md.
