# Search and answer-engine discovery

Primary topic: **startup product directory**, supported by real software categories, reviewed product pages, tools and original launch guides.

## Implemented

- Page-specific titles, descriptions, canonical URLs, social cards and search-preview directives.
- XML sitemap generated from all approved products, all categories, real taxonomy pages, public maker profiles, launch archives, tools, guides and directory references. All public tool pages and product review pages are included. Drafts, pending listings and private pages are excluded. Query variations canonicalize to their collection.
- Every public page declares index, follow, including local/preview deployments, filtered catalog pages and empty review pages. robots.txt allows public crawling. Account, authentication and admin screens remain private.
- SoftwareApplication, ItemList, BlogPosting, BreadcrumbList and visible-question FAQ data. Reviews and pricing remain tied to actual catalog facts; no invented ratings or paid ranking promises.
- Visible direct answers, comparison criteria, guide contents, related resources and a public listing/backlink policy.
- Every approved canonical product page includes a direct ordinary website link without nofollow or ugc. Actual advertisement placements use sponsored qualification; payment is not required for the ordinary listing link.
- The machine-readable map links every approved listing. Product and guide Markdown have canonical headers pointing back to their HTML pages.
- Optional Search Console and Bing verification meta tags.

## Production configuration

Set `NEXT_PUBLIC_SITE_URL` to the actual public HTTPS origin **before building**. Use the same origin for the deployment and authentication configuration. Do not use an unowned example domain. All public pages allow indexing; SITE_INDEXING is no longer an indexing switch. Localhost is accessible only on your computer, so public discovery still requires deployment on your domain.

Optional `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION` values render public ownership meta tags. No ownership verification or sitemap submission has been performed automatically.

After deployment, verify `/robots.txt`, `/sitemap.xml`, a canonical product page and a guide on the public host. Verify ownership in Search Console, submit the sitemap, inspect representative URLs and monitor impressions, clicks, indexing and conversions. No code change guarantees Google rankings, backlink value or AI Overview inclusion.

## Validation

`node --import tsx --test tests/discovery-seo.test.ts` checks indexing configuration, metadata, JSON-LD escaping, link qualification and guide content.

With the app running, `node --import tsx scripts/verify-seo.ts` performs read-only database and HTTP checks, including the website link and structured data on **every approved product page**, approved-only sitemap and machine-map coverage, article metadata, canonical Markdown, public index/follow directives and badge delivery and social-image delivery. Results are written to `seo-verification.json`.

The sitemap is a single XML file for the current catalog. Before exceeding 50,000 URLs, split it into sitemap files with an index. It deliberately omits made-up modification timestamps for pages without a recorded update.

## Listing badges and return links

Every approved product page and its owner edit screen includes a product-specific attribution badge, copyable HTML and a return-link checker. The HTML links directly to the canonical product listing, without nofollow, ugc or sponsored. Makers must publish the code on their own sites; the directory cannot install links on third-party websites.

The checker fetches only the approved listing's stored official website through the existing HTTPS/public-network guard. It reports source-HTML link presence, restrictive rel attributes and page-level nofollow directives. It honors the HTML base URL, ignores script/comment/template examples and returns separate found/followed results. It does not execute JavaScript, verify indexing or guarantee ranking value. One check per listing per minute is allowed within each running server process. No product status or private data is changed.

Badges are optional. Product approval and ordinary website links do not depend on a reciprocal link. Private drafts and pending submissions do not receive public badges or checker access.

## Latest verified result — 22 October 2026

- Production build and TypeScript passed.
- 49 regression tests passed, including badge escaping and backlink detection fixtures.
- 57 read-only integration checks passed across the public SEO suite and final backlink/leaderboard checks.
- 31 approved listings have followed official website links.
- 210 public URLs are in the sitemap, including all 73 tool pages and every approved product review page.
- Chrome verified badge display, copy interaction and public index/follow metadata.
- The final live checker successfully fetched a listed website and returned a source link result; repeated checks returned HTTP 429.

Run `scripts/verify-seo.ts` for the full SEO audit and `scripts/verify-backlinks.ts` for live checker and rate-limit checks. These checks read public data and do not modify product records.
