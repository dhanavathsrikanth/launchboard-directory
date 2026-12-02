# Product SEO/AEO fixes — 25 October 2026

Implemented in the local codebase. These changes have not been deployed to a public domain.

| Audit finding | Result |
|---|---|
| Approved pages disappear during edits | Fixed: proposed revisions live separately in existing product_details JSON. Public records remain approved and unchanged until approval. |
| Software schema accuracy | Fixed category mapping, actual dates and platform facts. Optional starting-price/currency fields feed both visible details and offers. Unknown prices and absent reviews remain absent. Genuine product facts and reviews still need to come from people. |
| Weak publication content | New submissions require a meaningful description; drafts may remain incomplete. Existing descriptions are retained and are not padded with invented content. |
| Production origin/indexing | Production requires an explicit public HTTPS origin. Local/preview copies default to noindex; SITE_INDEXING=false works. Actual domain setup remains pending. |
| HTTP 200 not-found pages | Fixed by checking public product existence in proxy before streaming; unavailable and unpublished product routes return HTTP 404 and noindex. |
| HTML/Markdown/API/MCP differences | Shared public facts include description, audience, use cases, platforms, problem, solution, differentiator, pricing, source, dates and URL-backed images. Private revisions/moderation data are excluded. |
| Thin discovery pages | Empty review pages and categories use noindex; empty review/category destinations are excluded from the sitemap. Search/facet URLs use noindex. Useful taxonomy hubs remain indexable. |
| Fixed collection/API limits | Added HTML collection/category/maker/review pagination and API nextOffset/hasMore. Taxonomy filtering happens in SQL before limiting. Top 100 remains intentionally bounded. |
| FAQ answers missing from initial HTML | Native expandable details retain server-rendered answer text; factual audience/platform/use-case answers added when available. |
| Media/social reliability | Uploaded approved screenshots and listing logos receive public URL representations. Added individual product social cards and a valid missing-logo response. |
| Freshness and provenance | Shared facts use actual publication/update records and identify maker-provided content. Product page shows its update date. Feed dates no longer change simply because a feed was fetched. |
| Unrated products shown as zero stars | API/MCP facts return rating:null with zero reviews. |
| Shallow SEO checks | URL checks validate values, regression policy tests updated, and integration tests now check actual HTTP statuses, content parity, schemas, pagination, sitemap choices and social-image responses. |
| Repeated product rendering work | Product/extra reads are request-deduplicated and rank uses a compact SQL result instead of materializing the launch board. Production field performance still needs measurement after deployment. |

## Publishing safeguards

- Rejection or requested changes to an update preserve the approved public listing.
- New revisions do not create another weekly launch entry.
- Concurrent reviewers can publish a revision only once.
- Stale review screens cannot approve a newer revision.
- Private edit/status/admin views display the proposed version; public views retain approved facts.
- Existing notification and queued-email paths continue to carry review outcomes. Email sending remains disabled until sender setup.
- No schema migration or production data backfill was required. Revision tests used the existing isolated Neon test branch and disposable fixtures.

## Validation

- 83 unit tests passed.
- TypeScript and final production build passed.
- Isolated database checks passed for live continuity, unauthorized edits, private data separation, requested changes, concurrent decisions, stale decisions, category replacement, unchanged launch history, and draft isolation.
- 12 checks passed against the production build: API pagination and disjoint pages; fact consistency and unrated values; factual schema; initial HTML FAQ answers; Markdown parity; actual product social image; HTTP 404 and noindex; facet noindex; empty-review policy; sitemap inclusion/exclusion; crawlable collection pagination.
- Admin queue rendered successfully against the local app.

The production build was validated with https://seo-test.example.com as an explicit test origin in a separate .next-seo-validation output directory. Your real domain settings were not replaced. Set NEXT_PUBLIC_SITE_URL to the real public HTTPS origin and rebuild before deployment.

## Still dependent on launch/data

A real domain and sender domain, genuinely useful maker content, accurate commercial prices, and authentic reviews cannot be manufactured by code. Search Console verification/indexing evidence, production CDN crawler access, actual citations, and field Core Web Vitals remain deployment checks. No ranking or AI citation is guaranteed.
