# Product listing SEO and AEO audit

Audit date: 25 October 2026. Scope: the current local Launchboard codebase and read-only responses from http://localhost:3003. No application behavior or data was changed during this audit.

## Assessment

The discovery foundation exists: approved listings have server-rendered descriptions, permanent URLs, canonical metadata, breadcrumbs, structured data, normal website anchors, sitemap entries, and machine-readable interfaces. The largest problems are listing continuity during editing, incomplete product information across representations, and tests that treat markup presence as proof of SEO readiness.

This is a code and local-response audit, not a production indexing report. Search Console coverage, actual rankings/citations, production CDN bot access, HTTPS/redirect configuration, and field Core Web Vitals were not available. Local development response times are not production performance measurements.

## Observations reproduced

- Public catalog API: HTTP 200, 32 approved products, all reporting zero reviews.
- Sitemap: HTTP 200, 218 URLs. Its generated origin is currently http://localhost:3000, as configured locally.
- Three sampled product pages returned HTTP 200 with canonical metadata and Organization, WebSite, BreadcrumbList, FAQPage, and SoftwareApplication schemas.
- ScrollLaunch schema category: `Marketing, SEO Tools, SaaS`; SkyLab: `AI, DevTool, Productivity`; agentskills.codes: `AI, Other, Productivity`.
- None of those samples emitted a rating/review. The paid and open-source samples also omitted offers.
- Product FAQ answer text was absent after removing script tags from the initial HTML in all three samples. The answer was present in JSON-LD; users can reveal it through the accordion.
- An unknown product returned HTTP 200 to Googlebot, a full Googlebot user agent, and OAI-SearchBot. It contained both an inherited index directive and a later noindex directive. Noindex protects compliant search indexing; this is not evidence that Google will index the error page.
- An empty product search returned HTTP 200, index/follow, and the unfiltered `/products` canonical.
- ScrollLaunch response: 392,523 bytes uncompressed, with inline data-image occurrences. The two other sampled product responses were about 198–201 KB. These are development responses, including framework overhead.
- `npx tsx --test tests/discovery-seo.test.ts tests/seo-audit.test.ts`: 12 passed.

## Prioritized findings

### 1. High: an ordinary maker edit removes an approved listing from public discovery

Evidence: `lib/actions/products.ts:100` always sends pending or draft on save; `lib/db/writes.ts:220` changes the live product status; `lib/db/queries.ts:336` serves only approved products; `lib/discovery.ts:6` includes only approved products.

An approved product's existing URL stops resolving to its public listing while an edit awaits moderation. It also drops from the sitemap, API, Markdown representation, and internal product collections. A description or screenshot correction should not interrupt an already approved page.

Recommended change: keep an approved published revision and store proposed edits separately. Approve and replace the published revision atomically. Explicit unpublishing should be a separate decision. Test approve → edit → pending revision → public URL still available → approve revision.

### 2. High for software rich results: schema presence is mistaken for eligibility

Evidence: `app/products/[slug]/page.tsx:59–80`.

`applicationCategory` is a comma-joined list of directory category names. Those values do not map to Google's supported app categories. Offers are emitted only for the `free` enum. Every current API product reports zero reviews, so no current listing has the rating/review property required for Google's software-app rich result.

This does not prevent ordinary indexing or AI citations. It means a SoftwareApplication script is not sufficient to claim rich-result readiness.

Recommended change: separate directory taxonomy from schema app type; map to supported values such as BusinessApplication or DeveloperApplication where accurate. Capture genuine, visible pricing and currency before generating offers. Keep markup factual when prices are unknown. Never invent prices or reviews, or label every freemium/open-source product free. Validate eligible examples with Google's Rich Results Test. If non-software listings are allowed, choose the entity type from actual product type.

Source: [Google software-app requirements](https://developers.google.com/search/docs/appearance/structured-data/software-app).

### 3. High for content usefulness: publishing accepts almost no substantive product description

Evidence: `lib/product-input.ts:26` accepts an empty description; `lib/actions/products.ts:25–30` makes detailed facts optional. The sampled SkyLab and agentskills.codes schema descriptions were only 85 and 75 characters respectively.

The minimum submission can be a name, a short tagline, website, pricing label, and category. That gives visitors and answer engines little evidence for questions about capabilities, audience, use cases, limitations, integrations, or alternatives. The three generic FAQ questions add little independent information.

Recommended change: introduce an editorial completeness check before approval: meaningful description, concrete capabilities, audience/use cases, supported platforms where relevant, and honest pricing information. Use relevant facts rather than an arbitrary word count. Add an admin completeness panel and distinguish maker claims from facts checked by the team.

Also fix `product.description ?? product.tagline` in JSON-LD and Markdown: empty strings pass through, while visible About text uses `product.description || product.tagline`. All representations should agree.

### 4. High before deployment: production origin and indexing controls have no guard

Evidence: `lib/site-config.ts:2–4`, `lib/seo.ts:8`, and `tests/discovery-seo.test.ts:5`.

The origin defaults to localhost, and indexable is always true. SITE_INDEXING=false and preview environment information are accepted but ignored. The tests explicitly require this behavior. The running local app at port 3003 currently emits canonicals and discovery links for port 3000.

Local origins are expected in development; this is not proof of a deployed production error. The risk is accidentally shipping localhost canonicals or indexing a preview copy because configuration mistakes do not fail validation.

Recommended change: validate a real HTTPS origin at production startup/build time, and make preview/indexing behavior an explicit product decision. Update the tests with that decision. Do not silently deploy a localhost fallback.

### 5. Medium: missing product URLs return streamed 200 responses

Evidence: `app/products/[slug]/page.tsx:37` returns metadata for a missing product, while the page invokes notFound at line 49. Runtime requests to an invented slug returned 200 with noindex for three crawler user agents.

Next.js can return 200 when not-found content is streamed. This is framework behavior, but simple fetchers and status-based monitors still see success instead of absence. Google receives noindex; do not describe this as an unprotected indexable error page.

Recommended change: resolve public product existence early enough to return the intended status before streaming, and test it against the production server as well as development. If a streamed 200 is retained, make error detection and metadata consistent and document the tradeoff. Avoid assertions that every invalid route necessarily returns 404 unless the implementation guarantees it.

### 6. Medium: the Markdown/API/MCP versions omit important listing facts

Evidence: `app/api/md/[slug]/route.ts:18–67`, `app/api/v1/products/route.ts:30–47`, `lib/public-api.ts:9`.

HTML displays problem, solution, differentiator, platforms, audience, use cases, tags, technology, and alternatives from product_details. Markdown never loads those details. The catalog API omits them and the full description, while the MCP product response lacks the extra detail fields too.

Agents explicitly using these interfaces receive less useful information than website visitors. These interfaces are useful integrations, but their existence does not cause Google or other answer engines to consume them.

Recommended change: create one public product projection shared by HTML, Markdown, API, and MCP, with canonical source URL, factual detail fields, pricing representation, and meaningful update/provenance fields.

### 7. Medium: empty reviews and arbitrary filters are deliberately indexable

Evidence: `lib/discovery.ts:14` adds a separate reviews URL for every product; `app/products/[slug]/reviews/page.tsx:25` emits indexable metadata regardless of review count; `app/products/page.tsx:13` gives every query the same metadata and canonical; `scripts/verify-seo.ts:24` explicitly asserts filtered indexability.

All 32 current products have zero reviews, so each receives a mostly empty, separately indexable review destination. Search/filter combinations also remain indexable, including no-result searches. Canonicals help consolidation but are not crawl controls.

Recommended change: decide which collection pages deserve independent search visibility. Keep useful category and comparison destinations indexable; consider merging empty reviews into the main page or holding those review URLs out of the sitemap until useful. Define a consistent search/facet crawling policy. This is a change to an existing deliberate policy, not an accidental missing attribute.

Source: [Google faceted navigation guidance](https://developers.google.com/crawling/docs/faceted-navigation).

### 8. Medium, scaling: catalog and review discovery stops at fixed limits

Evidence: `lib/db/queries.ts:237` defaults to 200 products; `app/products/page.tsx:16` requests 500; `components/CatalogPage.tsx:25,47,63` uses 100/1000 limits; `app/api/v1/products/route.ts:13` caps at 200; `lib/db/queries.ts:454` caps reviews at 50.

There is no corresponding public pagination for the full catalog, API, or review archive. Older products can lose normal collection links, and clients cannot enumerate the full catalog through the API. Taxonomy pages fetch a limited global list and then filter it, so a tag can show an empty or incomplete result even when approved products exist outside that limit. The sitemap still provides another discovery path, so these products are not necessarily completely orphaned.

Recommended change: paginate in SQL within the selected taxonomy, add crawlable collection page links, cursor pagination for APIs, and a review archive. Test with datasets larger than the current caps.

### 9. Medium for simple fetchers: visible FAQ answers depend on interaction

Evidence: `app/products/[slug]/page.tsx:170` and `components/ui/accordion.tsx:25`; confirmed by three raw HTML responses.

The collapsed Radix accordion omits answer text from initial rendered HTML, while JSON-LD includes it. Google can render JavaScript and expandable answers are not inherently invalid, but simple HTML-to-text systems may miss this content.

Recommended change: server-render the answer text and use an accessible expandable presentation that retains it in the DOM, or expose the relevant answers in ordinary visible product sections. Test extracted content, not just the existence of FAQPage JSON-LD.

Do not prioritize this as a Google FAQ rich-result fix: Google's documentation states that FAQ rich results stopped appearing on 7 May 2026. Useful questions and answers still serve readers.

Source: [Google documentation changelog](https://developers.google.com/search/updates).

### 10. Medium: media URLs and social previews need a reliable public representation

Evidence: `components/ProductGallery.tsx:39`, `app/products/[slug]/page.tsx:39`, `lib/db/queries.ts:191–197`, `app/api/product-logo/[slug]/route.ts:9–10`.

Uploads can be stored as data URIs and embedded in HTML, increasing document size and reducing the usefulness of images as separately crawlable/cacheable assets. Product social metadata uses the logo rather than a dedicated preview card. A missing logo is replaced by an SVG data URI; metadata rewrites any data URI to the logo API, but that endpoint only supports base64 PNG/JPEG/WebP, so the missing-logo path produces a broken social image. This fallback defect is established from code; the current API sample had no missing logos.

Recommended change: public URLs for approved product images, responsive screenshot variants, descriptive captions/alt text supplied per screenshot, and a product-specific social-card image with a working fallback. Retain access controls for unpublished media. Measure production LCP/CLS and transfer sizes before claiming a Core Web Vitals failure.

### 11. Medium for trust/freshness: no shared public record of when facts were updated or checked

Evidence: `lib/db/queries.ts:38–43,306–355`, product facts in `app/products/[slug]/page.tsx`, and `lib/public-api.ts:17`.

The database has updated_at, but ProductDetail does not expose it. Main product facts and machine interfaces do not say when pricing/features were updated or checked. Atom feeds assign the current time to entries on every fetch, even when content is unchanged.

Recommended change: expose actual publication/update dates; use a separate verified-at field only when someone has actually verified the facts; use real content dates in feeds. Link maker identities where a public profile exists and identify whether claims come from the maker or an editorial review. Dates alone do not confer authority or guarantee citations.

### 12. Medium for agent accuracy: unrated products are returned with rating 0

Evidence: `app/api/v1/products/route.ts:41`, contrasted with the Markdown route's n/a and HTML's No reviews.

Zero reviews and a zero-star rating are different facts. The API currently returns both reviews:0 and rating:0 for all current products. Consumers that ignore the count could describe products as poorly rated.

Recommended change: return null/omit rating when review count is zero, and use the same semantics across public interfaces.

### 13. Medium: the existing audit tooling produces false confidence

Evidence: `lib/seo-audit.ts:29–34`, `scripts/verify-seo.ts:21–24`, `tests/discovery-seo.test.ts:5`.

Canonical checks only require a value, social checks only require metadata presence, and listing verification checks schema type names rather than required properties or alignment with visible facts. It does not check image HTTP status, metadata origin correctness against deployment policy, raw answer visibility, full-catalog pagination, or edit-to-pending continuity. Existing verification JSON is a saved result, not proof of the current state. Character-count rules are heuristics, not Google's ranking requirements.

Recommended change: add integration tests for published revision continuity, origin validation, production error statuses, actual image retrieval, schema requirements when eligible, extracted factual content, representation parity, and large-catalog discovery. Label the simple SEO checker as a basic on-page checklist rather than a ranking or AEO score.

### 14. Low/medium, performance risk to measure: product rendering does repeated expensive work

Evidence: metadata and page each fetch product/details; `getProductBySlug` at `lib/db/queries.ts:347` loads an entire launch board to calculate rank; `components/AppShell.tsx` performs session work; `components/RightRail.tsx` loads a board for the shared shell. Root and product routes are force-dynamic.

This adds database and auth dependencies to every crawler request. It is not a measured production Core Web Vitals failure. Dynamic rendering itself is not an SEO problem.

Recommended change: request-deduplicate public product facts, compute rank efficiently, isolate personalized voting/session data, cache public facts where safe, and profile the production build. Do not publicly cache authenticated responses.

## What should remain

- Approved-only access control on public product/API/Markdown queries.
- Escaped JSON-LD; real aggregate ratings rather than synthetic upvote-derived ratings.
- Server-rendered product descriptions and internal product/category links.
- Stable slugs across ordinary maker edits.
- Sitemap, crawler access, canonical links, and optional integration interfaces.
- The distinction between ordinary reviewed editorial links and paid ad surfaces. The promoted rail already has a sponsored qualifier; do not indiscriminately nofollow all ordinary product links. Ensure actual paid external placements are qualified when sold.

## Recommended implementation order

1. Published revisions for maker edits; production-origin checks; reliable missing-product behavior.
2. Shared public product projection, meaningful submission completeness checks, schema category/pricing accuracy, and unrated-value semantics.
3. Explicit indexation policy, collection/API pagination, and taxonomy queries that filter before limiting.
4. Rendered answer text, public media URLs/social cards, genuine update/provenance fields, and production profiling.
5. Regression checks and production Search Console monitoring.

## AEO expectations and external validation

Google says its search AI features build on ordinary search indexing and useful content; there is no special required AEO schema. It also says llms.txt and Markdown are not special ranking inputs for Google Search. Keep those interfaces for clients that use them, but prioritize accurate, useful public pages.

- [Google AI features and your website](https://developers.google.com/search/docs/appearance/ai-features)
- [Google generative AI optimization guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)
- [OpenAI crawler documentation](https://developers.openai.com/api/docs/bots)

The wildcard robots rule permits public pages at the application level. Production WAF/CDN access, verified crawler requests, search inclusion, and actual citations still require production evidence. A successful local response or a dofollow link does not guarantee ranking, indexing, or an AI citation.
