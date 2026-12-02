# Complete 2027 Maker Output Roadmap (Features 1–5)

> **Goal:** Turn Launchboard from a passive link directory into an **AI-era distribution, attribution, proof, fulfillment & developer-alert engine** covering all five high-leverage outputs for product developers and submitters:
> 1. **AI Visibility Telemetry & Listing Readiness Engine** (Part I)
> 2. **Attributed Traffic, Surface Breakdown & Conversion Intelligence** (Part II)
> 3. **Dynamic Rank Proof, Badge Studio & Launch Kit** (Part III)
> 4. **Real Directory Fulfillment & Self-Serve Backlink Tracker** (Part IV)
> 5. **Maker Webhooks, Real-Time Alerts & Weekly ROI Digest** (Part V)

---

# Part I — Feature 1: AI Visibility Telemetry & Listing Readiness Engine

## 1. Deep Codebase Investigation & Current Gaps

An audit of `scrolllaunch-clone` shows that **the machine-readable distribution pipes already exist**, but almost none of their output or telemetry is surfaced back to the product developer/submitter.

### What already exists
- **Canonical projection (`lib/product-facts.ts`):** `productFacts(product, extra)` normalizes `description`, `pricingLabel`, `startingPrice`, `currency`, `categories`, `platforms`, `audience`, `useCases`, `tags`, `tech`, `alternatives`, `problem`, `solution`, `differentiator`, `screenshots`, `reviews`, `rating`, `upvotes`, `publishedAt`, `updatedAt`, and `markdown`.
- **Machine-readable endpoints:**
  - `app/api/md/[slug]/route.ts` — Canonical Markdown twin (`/api/md/[slug]`) using `productMarkdown(facts)` plus up to 20 visible reviews.
  - `app/api/mcp/route.ts` — Streamable HTTP JSON-RPC 2.0 MCP server exposing `search`, `leaderboard`, `product`, and `directories`, advertised via `app/.well-known/[...document]/route.ts` (`mcp.json`, `mcp/server-card.json`).
  - `app/api/v1/products/route.ts` & `app/v1/[[...endpoint]]/route.ts` — Public REST catalog, search, leaderboard, and product JSON APIs.
  - `app/llms.txt/route.ts` — Dynamic `/llms.txt` index linking approved products, categories, guides, tools, and machine interfaces.
  - `app/products/[slug]/page.tsx` — Emits `SoftwareApplication`, `FAQPage`, and `BreadcrumbList` JSON-LD alongside server-rendered `<details>` FAQ answers.
- **Website auditing & SSRF protection:**
  - `lib/safe-fetch.ts` (`safeFetch`, `publicHost`) enforces public HTTPS, DNS resolution checks, redirect caps, size/timeout limits, and TLS inspection.
  - `lib/seo-audit.ts` (`buildSeoReport`) and `lib/listing-prefill.ts` (`structuredListingDetails`) already parse HTML meta tags, `robots.txt`, sitemaps, and `application/ld+json` `SoftwareApplication`/`Product` blocks.
  - `app/api/backlink/[slug]/route.ts` already persists per-listing off-site check metadata (`badgeValid`, `badgeCheckedAt`, `badgeVerifiedAt`) in `product_details.data` with rate-limiting.
- **Current maker analytics (`app/api/events/route.ts`, `lib/db/schema.ts`, `lib/directory-data.ts`, `components/WorkspacePage.tsx`):**
  - `product_events` (`product_id`, `kind`, `day`, `visitor`, `created_at`) only logs client-side `view` and `click` via `components/ProductTracker.tsx`, deduplicated once per UTC day per `lb_visitor` cookie.
  - `/dashboard/analytics` renders a daily chart (`DiscoveryChart.tsx`) of `views` and `clicks`, CTR, all-time `upvotes`/`reviews`, and CSV export (`AnalyticsExport`).

### Critical gaps causing low submitter output
1. **Zero visibility into AI & API consumption:** `/api/md/[slug]`, `/api/mcp`, `/api/v1/products`, `/v1/*`, `/llms.txt`, and bot crawls of `/products/[slug]` record **nothing**. A product fetched 40 times by AI agents or MCP clients shows `0 views` in the maker dashboard.
2. **No distinction between human visitors, AI retrievers, and bulk crawlers:** `app/api/events/route.ts` relies on browser JS (`useEffect`) and an `Origin` check (`request.headers.get('origin') !== request.nextUrl.origin`), which by design excludes every server-side agent, MCP client, CLI, and search/answer-engine bot.
3. **No diagnostic score for *why* AI skips or misquotes a product:** `lib/product-input.ts` allows submissions without `startingPrice`, `useCases`, `platforms`, `alternatives`, `problem`, `solution`, or `unique`, and makers never see how incomplete fields degrade their `SoftwareApplication` JSON-LD, `FAQPage`, or Markdown twin.
4. **No own-site AEO verification:** Launchboard verifies backlinks (`ListingBadge`), but doesn't tell the developer whether *their own website* blocks AI search bots in `robots.txt`, lacks `llms.txt`, or lacks matching `SoftwareApplication` schema.
5. **No query/intent feedback loop:** When an MCP client or REST consumer runs `search` (`q=...`, `category=...`), the matching products' makers never learn *what search intents* surfaced their product.

---

## 2. How to Beat 2027 Competitors

Most directories in 2026–2027 stop at one of two shallow patterns:
- **Pattern A (Vanity Analytics):** Pageviews, upvotes, and a generic "Do-follow badge" without telling the maker whether buyers or AI systems actually found them.
- **Pattern B (Static Checklist / Black-Box Score):** A generic "SEO score: 78/100" with no proof of real agent reads and no comparison to category peers.

Launchboard can leapfrog both by making **Feature 1 a closed-loop AI Distribution & Readiness System** with five distinct differentiators:

1. **Real Multi-Channel Telemetry (Human + Live AI Retrievers + MCP + API + Crawlers):**
   - Separate **Live AI User Retrievals** (high-intent, triggered when a human asks ChatGPT/Perplexity/Claude/MCP a question — e.g., `ChatGPT-User`, `Perplexity-User`, `Claude-User`, `OAI-SearchBot`, MCP `tools/call`) from **Indexing/Training Crawlers** (`GPTBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`, `CCBot`) and **REST API consumers**.
   - Track **both direct lookups** (`/api/md/[slug]`, `/products/[slug]`, `mcp:product`) **and discovery impressions** (`mcp:search`, `mcp:leaderboard`, `/api/v1/products`, `/llms.txt` appearances).
2. **Privacy-Safe "Intent & Query Radar":**
   - Capture normalized, sanitized search terms & category filters from MCP `search` and `/api/v1/products` that returned a maker's product in the top results, aggregated daily (`product_agent_queries`). Makers see *"Agents matched your product for: `local-first crm`, `postgres analytics`"*—actionable positioning intelligence no traditional directory gives.
3. **"See What AI Sees" Live Twin Simulator:**
   - Inside `/dashboard/products/[id]/status` and `/dashboard/analytics`, render the exact Markdown (`/api/md/[slug]`), MCP JSON payload, Schema.org JSON-LD, and a **deterministic Answer Synthesis Preview** (showing the exact answers AI extracts for *"What does it cost?"*, *"Who is it for?"*, *"What does it replace?"*, and flagging `"Unknown / Missing"` gaps before the maker even launches).
4. **Two-Way Website AEO Audit + One-Click Fix Kit:**
   - Using `safeFetch`, audit the maker's own domain (`product.website`) for `/llms.txt`, AI crawler rules in `/robots.txt`, canonical/OG health, and `SoftwareApplication` JSON-LD alignment—then generate copy-pasteable `llms.txt` and JSON-LD snippets pre-filled from their Launchboard listing.
5. **Category Top-Quartile Benchmarking:**
   - Compare each product's Readiness Score and weekly AI retrieval rate against anonymized category medians and top-10% averages (never exposing individual competitors' private telemetry).

---

## 3. Architecture & Technical Design

### 3.1. Database Schema (`lib/db/schema.ts` + `drizzle/0006_ai_visibility.sql`)

**Do NOT put raw bot/agent hits into `product_events`.**
`product_events` is keyed by `(product_id, kind, day, visitor)` for human browser deduplication. AI agents and crawlers do not carry cookies, hit repeatedly, and include multi-product list endpoints (`search`, `leaderboard`). Writing raw row-per-hit logs would bloat Postgres and hurt read latency.

Instead, use **daily aggregated rollup tables** with atomic `ON CONFLICT ... DO UPDATE` upserts:

```sql
-- 1. Daily AI/Agent & Machine Discovery Rollup
CREATE TABLE "product_agent_daily" (
  "product_id" uuid NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "day" text NOT NULL,                       -- YYYY-MM-DD (UTC)
  "channel" text NOT NULL,                   -- 'markdown' | 'mcp' | 'rest_api' | 'html_ai_bot' | 'llms_txt'
  "agent_family" text NOT NULL,              -- 'openai' | 'anthropic' | 'perplexity' | 'google_ai' | 'mcp_client' | 'other_ai' | 'api_client'
  "intent" text NOT NULL,                    -- 'direct_read' | 'search_match' | 'leaderboard_hit' | 'crawler_index'
  "hits" integer NOT NULL DEFAULT 0,
  "updated_at" timestamp with time zone NOT NULL DEFAULT now(),
  PRIMARY KEY ("product_id", "day", "channel", "agent_family", "intent")
);
CREATE INDEX "product_agent_daily_day_idx" ON "product_agent_daily" ("day");

-- 2. Aggregated Query / Topic Radar (what agents searched when this product matched)
CREATE TABLE "product_agent_queries" (
  "product_id" uuid NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "day" text NOT NULL,
  "channel" text NOT NULL,                   -- 'mcp' | 'rest_api'
  "query_norm" text NOT NULL,                -- lowercased, trimmed, max 80 chars, PII-scrubbed
  "hits" integer NOT NULL DEFAULT 0,
  PRIMARY KEY ("product_id", "day", "channel", "query_norm")
);
CREATE INDEX "product_agent_queries_product_day_idx" ON "product_agent_queries" ("product_id", "day");

-- 3. Cached Readiness & Off-Site AEO Audit Snapshot (avoid re-fetching maker sites on render)
CREATE TABLE "product_readiness_audits" (
  "product_id" uuid PRIMARY KEY REFERENCES "products"("id") ON DELETE CASCADE,
  "listing_score" integer NOT NULL,          -- 0..85 (on-platform deterministic score)
  "onsite_score" integer NOT NULL DEFAULT 0, -- 0..15 (off-site llms.txt / robots / JSON-LD)
  "total_score" integer NOT NULL,            -- 0..100
  "breakdown" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "onsite_checks" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "audited_at" timestamp with time zone NOT NULL DEFAULT now()
);
```

#### Why this schema scales cleanly
- **Bounded row growth:** At most a handful of rows per product per day regardless of crawl volume (`hits = hits + 1`).
- **Zero impact on `product_events`:** Existing human `views`/`clicks` queries and `tests/workspace.test.ts` remain untouched.
- **Fast dashboard queries:** Single indexed `WHERE product_id = ANY(...) AND day >= $since` query for 7/14/30-day charts.

---

### 3.2. Agent Classification & Non-Blocking Ingestion (`lib/agent-telemetry.ts`)

#### Classifier design (`classifyUserAgent(ua, clientInfo?)`)
Maintain a deterministic, testable classifier returning `{ isAiOrMachine: boolean; family: AgentFamily; intentClass: 'live_retriever' | 'crawler_index' | 'mcp_client' | 'api_client' | 'human_or_unknown' }`:

- **OpenAI:** `OAI-SearchBot` / `ChatGPT-User` (`live_retriever`), `GPTBot` (`crawler_index`)
- **Anthropic:** `Claude-User` / `Claude-SearchBot` (`live_retriever`), `ClaudeBot` / `Claude-Web` / `anthropic-ai` (`crawler_index`)
- **Perplexity:** `Perplexity-User` (`live_retriever`), `PerplexityBot` (`crawler_index`)
- **Google AI:** `Google-Extended` / `Gemini-Deep-Research` (`crawler_index` / `live_retriever`)
- **Other AI / Search:** `Applebot-Extended`, `meta-externalagent`, `Meta-ExternalFetcher`, `Amazonbot`, `MistralAI-User`, `DuckAssistBot`, `YouBot`, `Bytespider`, `CCBot`
- **MCP clients:** Detected from `/api/mcp` `POST` requests (optionally inspect `clientInfo.name` in `initialize` or `User-Agent`, fallback `'mcp_client'`).
- **Content negotiation on `/products/[slug]`:** Also detect `Accept: text/markdown` or `x-purpose` / bot UAs on HTML product routes.

#### Zero-Latency Execution (`after()` from `next/server`)
- Public endpoints (`/api/md/[slug]`, `/api/mcp`, `/api/v1/products`, `/v1/[[...endpoint]]`, `/products/[slug]`) **must not wait** on telemetry SQL writes.
- Wrap telemetry recording in `after(async () => { ... })` (Next.js 16 built-in post-response hook) with a strict `try/catch` so telemetry errors can never fail a public API or page response.
- Note on `proxy.ts`: `proxy.ts` currently matches `/products/:path*` to validate slug existence. Keep telemetry *inside* `app/products/[slug]/page.tsx` (using `headers()` to read `user-agent` and `accept`) rather than `proxy.ts` so edge/middleware remains minimal and fast, and only approved products that actually render get logged.

#### Noise, Abuse, & Inflation Safeguards
1. **Batch `search` / `leaderboard` upserts:** Use a single `unnest($1::uuid[])` SQL upsert rather than N queries per returned product. Only count the top 10 returned products on `search` / `leaderboard` as `search_match` / `leaderboard_hit` impressions (so `limit=100` scrapers don't inflate every product in the catalog equally).
2. **Per-instance burst deduplication (in-memory LRU/Map):** Collapse identical `(ipHash, productId, channel, ua)` bursts within a 60-second window before upserting so retry storms or automated health checks don't skew metrics.
3. **Query sanitization (`sanitizeAgentQuery(q)`):** Strip URLs, emails, control characters, and strings `< 2` chars or `> 80` chars before writing to `product_agent_queries`. Never store raw IP addresses or full User-Agent headers in Postgres.
4. **Ignore internal self-fetches:** Skip recording when `User-Agent` matches `LaunchboardTools/1.0` (used by `safeFetch`) or internal QA headers.

---

### 3.3. Listing Readiness & AEO Scoring Rubric (`lib/readiness-score.ts`)

Create a pure, deterministic scorer:
`scoreProductReadiness(facts: PublicProductFacts, extra: Record<string, unknown>, onsite?: OnsiteAeoResult | null): ReadinessReport`

Total = **100 points** (**85 pts** On-Platform Listing Readiness + **15 pts** Maker Website AEO Bridge), broken into 5 transparent pillars with exact fix instructions and links to `/dashboard/products/[id]/edit` or `/tools/*`:

#### Pillar 1: Core Identity & Disambiguation (20 pts)
- **Specific tagline (5 pts):** Present, 15–80 chars, not identical to product name.
- **Substantive description (10 pts):** `>= 200` chars (+5), `>= 400` chars with clear capability detail (+5) — directly addresses Finding #3 in `docs/product-seo-aeo-audit-2026-10-25.md`.
- **Category & visual identity (5 pts):** `>= 1` category assigned and non-placeholder logo uploaded.

#### Pillar 2: Answer-Ready Narrative (20 pts)
- **Problem statement (7 pts):** `extra.problem` >= 60 chars (allows AI to match *"what problem does X solve?"*).
- **Solution explanation (7 pts):** `extra.solution` >= 60 chars.
- **Clear differentiator (6 pts):** `extra.unique` >= 50 chars (critical when AI answers *"why choose X over Y?"*).

#### Pillar 3: Structured AEO Taxonomies (25 pts)
- **Use cases / `featureList` (8 pts):** `>= 3` concrete `useCases` (feeds `SoftwareApplication.featureList` and FAQ answers).
- **Target audience (5 pts):** `>= 2` `audience` entries.
- **Alternatives mapping (6 pts):** `>= 2` `alternatives` (unlocks comparison & `/alternatives/[slug]` retrieval).
- **Platforms & stack/tags (6 pts):** `>= 1` `platforms` (`operatingSystem`) (+3) and `>= 3` `tags`/`tech` (+3).

#### Pillar 4: Commercial, Proof & Trust Signals (20 pts)
- **Complete pricing transparency (7 pts):** `free`/`open_source`, OR `paid`/`freemium` with explicit numeric `startingPrice` + `currency` (ensures `SoftwareApplication.offers` is emitted).
- **Visual & demo proof (6 pts):** `>= 2` screenshots (+4) and demo `video` URL (+2).
- **Social proof & maker authority (7 pts):** Maker profile completeness `>= 80%` (+3) and `>= 1` visible community review unlocking `AggregateRating` (+4).

#### Pillar 5: Maker Website AEO Bridge (15 pts — async, cached in `product_readiness_audits`)
Triggered manually via "Run AI Website Check" button (with 60s cooldown like `api/backlink/[slug]`) or automatically once on submission/approval:
- **`robots.txt` allows AI search retrievers (5 pts):** Fetches `/robots.txt` via `safeFetch`; passes if `OAI-SearchBot`, `PerplexityBot`, `ClaudeBot`, and `*` are not blocked from `/`.
- **`llms.txt` present on maker domain (4 pts):** Fetches `/llms.txt`; passes if HTTP 200 and non-empty `text/plain` / `text/markdown`.
- **Homepage `SoftwareApplication` / `Product` JSON-LD (4 pts):** Uses `structuredListingDetails(html)` to verify schema presence on `product.website`.
- **Return link / verified attribution (2 pts):** Reads `extra.badgeValid` (already computed by `/api/backlink/[slug]`).

#### Readiness Grades & Actionable Output
- **90–100 (`AI-Ready`):** Eligible for verified "AI-Ready Listing" indicator in dashboard + high schema/markdown completeness.
- **70–89 (`Good, Gaps Remaining`):** Lists exact missing points sorted by point impact (e.g., `+6 pts: Add 2 alternatives so AI recommends you in "X vs Y" queries`).
- **< 70 (`Low Visibility Risk`):** Highlights critical blind spots (e.g., *"AI agents cannot cite your pricing because `startingPrice` is missing"*).

---

### 3.4. Off-Site AEO Check & Fix Kit Generator (`app/api/readiness/[slug]/route.ts` & `lib/readiness-fixes.ts`)

1. **`POST /api/readiness/[slug]`:**
   - Authenticated owner (or admin) only — verifies `product.makerId === user.id || isAdmin(user)`.
   - Uses `safeFetch` (SSRF-protected, 60s per-slug cooldown) to inspect:
     1. `product.website` HTML (extracting `application/ld+json` via `structuredListingDetails` and `<link rel="canonical">` / meta robots via `buildSeoReport`).
     2. `${origin}/robots.txt` (checking AI crawler directives: `OAI-SearchBot`, `ChatGPT-User`, `GPTBot`, `PerplexityBot`, `ClaudeBot`).
     3. `${origin}/llms.txt` (checking HTTP 200 & basic markdown heading).
   - Computes `scoreProductReadiness(...)` and upserts `product_readiness_audits`.
   - Returns full `ReadinessReport` JSON + generated fix snippets.
2. **Generated Copy-Paste Fix Kit (`lib/readiness-fixes.ts`):**
   - **Starter `llms.txt` file** pre-populated with the maker's `productFacts` + a link to their canonical Launchboard Markdown twin (`/api/md/[slug]`).
   - **Starter `SoftwareApplication` JSON-LD `<script>`** matching their exact Launchboard pricing, platforms, and `sameAs` Launchboard URL.
   - **Recommended `robots.txt` block** allowing AI search retrievers (`OAI-SearchBot`, `PerplexityBot`, `ClaudeBot`) while letting the maker decide separately on training bots (`GPTBot`, `CCBot`).

---

### 3.5. UX & Workspace Integration (Where Makers See the Output)

Surface Feature 1 across **four high-intent touchpoints** without cluttering public pages:

1. **Live Readiness Meter inside `ProductForm.tsx` (Draft & Edit):**
   - Sticky/inline compact readiness bar while editing: shows current On-Platform Score (`0–85`) + top 3 missing high-impact fields in real time as the maker types `description`, `useCases`, `alternatives`, `startingPrice`, etc.
   - Gives instant gratification *before* hitting Submit.

2. **AI & Launch Readiness Card on `/dashboard/products/[id]/status`:**
   - Shows the product's **Total Readiness Score (`0–100`)**, prioritized fix checklist with deep links to `/dashboard/products/[id]/edit#<field>`, **"Run Website AEO Check"** button, and the **"See What AI Sees"** tabbed preview:
     - *Tab 1: Synthesized AI Summary* (exact answers extracted for Cost, Best For, Alternatives, Use Cases, with missing fields called out in amber)
     - *Tab 2: Markdown Twin* (live preview of `/api/md/[slug]`)
     - *Tab 3: MCP Tool Payload* (live JSON output of `tools/call: product`)
     - *Tab 4: Own-Site Fix Kit* (copyable `llms.txt`, JSON-LD, `robots.txt`)

3. **Expanded `/dashboard/analytics` (`components/WorkspacePage.tsx` + `DiscoveryChart.tsx`):**
   - Add a second analytical lens right next to Human Views/Clicks:
     - **Stat cards:** `AI & Agent Fetches` (split: Live AI Retrievals vs. Crawlers), `MCP & API Reads`, `Query Matches`, and `Avg. Readiness Score`.
     - **Stacked/Toggleable Chart:** Extend `DiscoveryChart.tsx` (or add `AgentDiscoveryChart.tsx`) to toggle `Human Views`, `Website Clicks`, `AI Retrievals`, and `MCP/API Reads` over the 7/14/30-day UTC window.
     - **Agent Breakdown Table:** Shows fetches by AI family (`OpenAI`, `Anthropic`, `Perplexity`, `Google AI`, `MCP Clients`, `REST API`) and channel (`Markdown`, `MCP`, `REST`, `HTML Bot`, `llms.txt`).
     - **Intent / Query Radar Table:** Top normalized queries that matched the maker's products in `mcp:search` / `api/v1/products`.
     - **Category Benchmark Banner:** *"Your score: 74/100 · DevTools Top-10 Avg: 89/100"*.
     - **Expanded CSV Export:** Include AI retrievals, MCP/API reads, and Readiness Score columns in `AnalyticsExport`.

4. **Admin Reviewer Helper (`app/admin/products/[id]/page.tsx`):**
   - Display the deterministic Readiness Score (`0–85`) and missing-field flags in the reviewer sidebar so moderators can give specific, structured feedback when requesting changes (`changes_requested`).

5. **Optional Content Negotiation Enhancement (`app/products/[slug]/page.tsx` / `proxy.ts`):**
   - Support `Accept: text/markdown` or `Vary: Accept` documentation and ensure `<link rel="alternate" type="text/markdown" href="/api/md/[slug]">` stays wired (already in `generateMetadata`), while logging both HTML AI-bot hits and direct `/api/md/[slug]` hits.

---

## 4. Phased Implementation Plan

### Phase 1: Schema, Pure Scorer & Unit Tests (Zero Public Risk)
- **Files:**
  - `lib/db/schema.ts` + `drizzle/0006_ai_visibility.sql` (`product_agent_daily`, `product_agent_queries`, `product_readiness_audits`).
  - `lib/readiness-score.ts` — Pure scoring rubric (`scoreProductReadiness`), category comparison helper, and synthesized AI-answer preview builder.
  - `lib/readiness-fixes.ts` — Safe generator for `llms.txt`, `SoftwareApplication` JSON-LD, and `robots.txt` snippets.
  - `lib/agent-telemetry.ts` — Pure `classifyUserAgent`, `sanitizeAgentQuery`, and burst-dedup helper.
  - `tests/readiness-score.test.ts` & `tests/agent-telemetry.test.ts` — Full unit test coverage (`node --import tsx --test`).

### Phase 2: Non-Blocking Telemetry Ingestion
- **Files:**
  - `lib/agent-telemetry-db.ts` — Batched SQL upserts (`recordAgentHit`, `recordAgentSearchMatches`, `getProductAgentAnalytics`, `getCategoryReadinessBenchmark`).
  - Wire `after()` hooks into:
    - `app/api/md/[slug]/route.ts` (`channel: 'markdown'`)
    - `app/api/mcp/route.ts` (`channel: 'mcp'`, logging `product` as `direct_read`, `search` top-10 as `search_match` + sanitized query, `leaderboard` top-10 as `leaderboard_hit`)
    - `app/api/v1/products/route.ts` & `app/v1/[[...endpoint]]/route.ts` (`channel: 'rest_api'`)
    - `app/llms.txt/route.ts` (log `llms_txt` bot/agent reads at site/category or top-level summary without hammering DB per 200+ products — e.g., only log if `llms.txt` is fetched by a recognized AI agent, or track site-level `llms.txt` reads separately in a lightweight counter so we never run 200-row upserts on every `/llms.txt` hit!)
    - `app/products/[slug]/page.tsx` (`channel: 'html_ai_bot'` when `classifyUserAgent` matches an AI crawler/retriever)

### Phase 3: Own-Site AEO Check API & Readiness Persistence
- **Files:**
  - `app/api/readiness/[slug]/route.ts` — Authenticated `POST` endpoint using `safeFetch` + `buildSeoReport` + `structuredListingDetails` + `robots.txt` & `llms.txt` checks, saving results to `product_readiness_audits`.
  - Auto-seed or refresh `listing_score` on product submission/update (`lib/actions/products.ts` and moderation approval in `lib/actions/admin.ts`).
  - `tests/readiness-onsite.test.ts` — Unit tests for `robots.txt` AI-bot parser (`OAI-SearchBot`, `PerplexityBot`, `ClaudeBot`, `GPTBot`, `Allow`/`Disallow` precedence) and `llms.txt` validator.

### Phase 4: Workspace, Status, Form & Admin UI
- **Files:**
  - `components/ProductForm.tsx` — Live On-Platform Readiness bar while editing/creating.
  - `components/workspace/ReadinessInspector.tsx` — "See What AI Sees" tabs (Synthesized Summary, Markdown, MCP JSON, Own-Site Fix Kit) + "Run Website AEO Check" trigger.
  - `app/dashboard/products/[id]/status/page.tsx` — Embed `ReadinessInspector` and score breakdown.
  - `components/WorkspacePage.tsx`, `components/workspace/DiscoveryChart.tsx`, `components/WorkspaceWidgets.tsx` — Expanded `/dashboard/analytics` with AI & Agent KPIs, channel/agent breakdown, Query Radar, Category Benchmark, and upgraded CSV export.
  - `app/admin/products/[id]/page.tsx` — Reviewer Readiness summary card.

### Phase 5: Verification & Low-Memory Build Validation
- Follow `BUILD_STATUS.md` Windows low-memory guidance (`LAUNCHBOARD_DIST_DIR`, `--max-old-space-size=1024`, `--webpack`) sequentially:
  1. `npm run typecheck`
  2. `npm test` (including new readiness, telemetry, and `robots.txt` parser tests)
  3. Isolated verification script (`scripts/verify-ai-visibility.ts`) testing:
     - `POST /api/mcp` (`product`, `search`) increments `product_agent_daily` and `product_agent_queries` without blocking response
     - `GET /api/md/[slug]` with `ChatGPT-User` increments `openai` / `live_retriever`
     - Private/draft products are never tracked or exposed in telemetry or readiness APIs to non-owners
     - `/api/readiness/[slug]` rejects unauthenticated or non-owner calls (`401`/`403`/`404`) and enforces `safeFetch` SSRF rules
  4. `npm run build`

---

## 5. Key Risks & How to Tackle Them

| Risk | Mitigation |
| --- | --- |
| **Crawler traffic bursts causing DB write pressure** | Aggregate into daily buckets (`product_agent_daily`), deduplicate identical `(ipHash, productId, channel, ua)` within 60s in memory, cap `search` attribution to top 10 results, and never log per-product rows on `/llms.txt` (log only product-specific endpoints or a single site-level `/llms.txt` counter). |
| **Added latency on public pages & APIs** | Execute all telemetry DB writes inside Next.js `after()` so TTFB overhead is 0 ms; cache Readiness snapshots in `product_readiness_audits` instead of running `safeFetch` during SSR. |
| **Spoofed User-Agents / query-log spam** | Separate *Live AI Retrievals* from *Generic/Bulk Crawlers* in the UI; sanitize/truncate `query_norm`; exclude internal `LaunchboardTools/1.0` fetches; never treat raw hits as ranking signals. |
| **False promises to makers ("AI will definitely cite you")** | Frame all copy factually (consistent with `docs/product-seo-aeo-fixes-2026-10-25.md`): *"Readiness measures how complete and machine-accessible your facts are across Launchboard and your site. It does not guarantee rankings or LLM citations."* |
| **Private draft leakage** | Public endpoints (`/api/md`, `/api/mcp`, `/api/v1`) already serve `status = 'approved'` only; `/api/readiness/[slug]` and `/dashboard/analytics` must strictly enforce `maker_id = user.id` (or admin). |

---

## 6. Success Metrics (How We Know This Wins 2027)

- **Maker Engagement:** % of submitters who expand optional AEO fields (`useCases`, `alternatives`, `startingPrice`, `problem`/`solution`) during launch submission rises sharply because the live Readiness Meter shows exact point gains.
- **Retention After Launch Week:** Makers return to `/dashboard/analytics` weeks after launch day because `AI & Agent Fetches` and `Intent Query Radar` keep updating even when weekly leaderboard traffic cools down.
- **Ecosystem Stickiness:** Makers deploy the generated `llms.txt` / JSON-LD fix kit and `ListingBadge` on their own domains, turning Launchboard into their canonical AI-discovery control center rather than a one-time launch form.

---

# Part II — Feature 2: Attributed Traffic, Surface Breakdown & Conversion Intelligence

> **Goal:** Prove exact ROI inside both Launchboard’s dashboard and the maker’s own analytics (GA4, Plausible, PostHog, Vercel Analytics) by attributing every view and outbound click to the exact discovery surface that drove it—without diluting canonical SEO dofollow links.

---

## 7. Deep Codebase Investigation & Current Gaps (Feature 2)

Inspecting every outbound link and tracking touchpoint in `scrolllaunch-clone` revealed four concrete attribution gaps and one live URL bug:

### What already exists
- **Global click & view tracking (`components/ProductTracker.tsx`, `components/AppShell.tsx`, `components/ProductExtras.tsx`):**
  - `ProductTracker` mounts on `/products/[slug]` (`components/ProductExtras.tsx`) and fires `{ slug, kind: 'view' }`.
  - `WebsiteClickTracker` mounts globally in `components/AppShell.tsx` and listens for clicks on any `a[data-product-slug]`, firing `{ slug, kind: 'click' }` to `POST /api/events`.
- **Event storage (`app/api/events/route.ts`, `lib/db/schema.ts`):**
  - `product_events` stores `(product_id, kind, day, visitor, created_at)` with a unique index on `(product_id, kind, day, visitor)` using a 30-day HTTP-only `lb_visitor` cookie hashed with SHA-256.
- **Outbound link surfaces:**
  - `app/products/[slug]/page.tsx` (`Visit website` hero CTA, with `data-product-slug` and `rel` toggled by `extra.badgeFollowed`).
  - `components/HomeLeaderboard.tsx` (weekly board row title link, with `data-track="website"`, `data-product-slug`, and `LISTING_LINK_REL`).
  - `components/ProductRow.tsx` (reused across `/products`, `/top`, `/recent`, `/upcoming`, `/categories/[slug]`, `/makers/[username]`, `/week/[year]/[week]`, `/tags/*`, `/tech/*`, `/platform/*`, `/alternatives/*`, and related products on `/products/[slug]`, with `data-track="website"` and `data-product-slug`).
  - `components/ProductComparison.tsx` (side-by-side `/compare/[a]-vs-[b]` cards).
  - `components/RightRail.tsx` ("Last week's best" links to `/products/[slug]`).
  - `components/ListingBadge.tsx` & `lib/backlinks.ts` (`badgeMarkup` links back to `/products/[slug]`).

### Critical gaps & defects found
1. **No surface or context attribution:** `WebsiteClickTracker` sends only `{ slug, kind: 'click' }`. Whether a click came from the homepage leaderboard, a category hub, an `/alternatives/` page, or the product hero is discarded. Moreover, the unique index `(product_id, kind, day, visitor)` silently drops a second click by the same visitor on a different surface the same UTC day.
2. **Outbound links are invisible in maker analytics (`GA4` / `Plausible` / `PostHog`):**
   - `HomeLeaderboard.tsx`, `ProductRow.tsx`, and `app/products/[slug]/page.tsx` link directly to `product.website` with no UTM attribution. Because `target="_blank"` with `rel="noopener noreferrer"` strips the HTTP `Referer` header (`noreferrer`!), traffic from Launchboard shows up as **"Direct" (unattributed)** in the developer's analytics!
   - *Note the exact contradiction:* `rel="noopener noreferrer"` is currently required by `LISTING_LINK_REL` (`lib/seo.ts`), which strips `Referer`—so **without UTM parameters, the maker literally sees 0 referral traffic from Launchboard in Google Analytics or Plausible.**
3. **Bug in `components/ProductComparison.tsx` (lines 93 & 150):**
   - `ProductComparison.tsx` currently hardcodes `href={`${productA.website}?utm_source=launchboard&utm_medium=compare&utm_campaign=${productA.slug}-vs-${productB.slug}`}`:
     - **Breaks URLs with existing query strings** (e.g., `https://example.com/?ref=home?utm_source=...`).
     - **Missing `data-product-slug`**, so clicks from `/compare/[a]-vs-[b]` are **never recorded** in `product_events` at all.
     - Uses `rel="noopener"` instead of respecting `LISTING_LINK_REL` / `badgeFollowed`.
4. **No inbound badge ROI tracking:** `badgeMarkup` (`lib/backlinks.ts`) links from the maker's website to `/products/[slug]`, but neither `ProductTracker` nor `/api/events` tracks referrals from the maker's embedded badge or `via=badge` / `document.referrer`, so makers never see how much traffic their badge brings back.
5. **No comparison or alternative intent insights:** Makers never learn which `/compare/[a]-vs-[b]` pages drive views/clicks or their head-to-head click share against rivals.

---

## 8. How to Beat 2027 Competitors (Feature 2)

Most directories either strip `Referer` silently (making themselves look useless in GA4) or spam ugly `?utm_source=...` strings into static `<a>` tags (hurting canonical link cleanliness). Launchboard can beat every competitor in 2027 by delivering **clean-SEO + full-funnel attribution + competitive intelligence**:

1. **SEO-Preserving Outbound Attribution (Clean HTML `href`, Rich Human UTMs):**
   - Keep SSR `href={product.website}` clean and canonical for crawlers, JSON-LD `sameAs`, and Markdown exports (and switch `LISTING_LINK_REL` from `'noopener noreferrer'` to `'noopener'` on ordinary approved listings where safe, or keep `noopener` + click-time UTM enrichment—note: `noopener` does not strip `Referer` in modern browsers, while click-time UTM gives exact surface granularity even across privacy browsers/apps that strip `Referer`!).
   - On human click (pointer down / click / auxclick), rewrite or navigate with a URL-safe `buildAttributedUrl(website, { source, medium, campaign, content })` helper so:
     - Existing query strings & `#hash` fragments are preserved (`new URL()`).
     - Maker-supplied existing `utm_*` params are respected (never overwritten unless configured).
     - Makers can toggle **"Smart UTM Attribution"** (`on` by default, or `off` for strict no-query-param destinations) and customize `utm_source` / `utm_campaign` in `/dashboard/products/[id]/edit`.
2. **Surface-by-Surface Conversion Funnel:**
   - Track views *and* clicks broken down by surface:
     - `weekly_board` (`/`, `/week/[year]/[week]`)
     - `product_hero` (`/products/[slug]`)
     - `category_hub` (`/categories/[slug]`)
     - `catalog_search` (`/products`, `/top`, `/recent`, `/upcoming`)
     - `alternatives_hub` (`/alternatives/[slug]`)
     - `compare_page` (`/compare/[a]-vs-[b]`)
     - `taxonomy_hub` (`/tags/*`, `/tech/*`, `/platform/*`, `/country/*`, `/makers/*`)
     - `related_rail` (`Discover similar products` / `RightRail`)
   - Show per-surface **Views → Outbound Clicks → Surface CTR** so makers discover *where* their best buyers actually convert.
3. **Head-to-Head Comparison Intelligence (`/compare/[a]-vs-[b]`):**
   - Track anonymized comparison metrics per product (`product_compare_daily`):
     - *"Your product appeared in 38 comparison views across 6 rival pairings this month."*
     - *"Head-to-head outbound click share: Acme (64%) vs. Rival X (36%)."*
   - Suggest high-converting comparison pages the maker can share in sales/marketing!
4. **Inbound Badge & Embed ROI Counter:**
   - Detect when a visitor arrives on `/products/[slug]` from the maker's own domain (`document.referrer` hostname matches `product.website` hostname, or `?utm_source=launchboard_badge` / `?via=badge` optional snippet) and count `badge_referral` views + downstream upvotes/reviews.
   - Proves to the maker: *"Your footer badge drove 27 visitors to your Launchboard reviews & social proof page this month."*
5. **Outbound UTM & Analytics Tester in Dashboard:**
   - Inside `/dashboard/analytics`, include an interactive **Outbound Link & UTM Previewer** showing the exact URLs a visitor receives from each surface (`weekly_board`, `compare`, `product_hero`, `alternatives`) so the developer can verify their GA4 / Plausible filters in 10 seconds.

---

## 9. Architecture & Technical Design (Feature 2)

### 9.1. Database Schema (`lib/db/schema.ts` + `drizzle/0007_surface_attribution.sql`)

Keep `product_events` intact for backward compatibility with existing unique daily totals (`views`, `clicks`), and add two compact daily rollup tables:

```sql
-- 1. Surface-level Views & Clicks Rollup
CREATE TABLE "product_surface_daily" (
  "product_id" uuid NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "day" text NOT NULL,                       -- YYYY-MM-DD (UTC)
  "kind" text NOT NULL,                      -- 'view' | 'click' | 'badge_referral'
  "surface" text NOT NULL,                   -- 'weekly_board' | 'product_hero' | 'category_hub' | 'catalog_search' | 'alternatives_hub' | 'compare_page' | 'taxonomy_hub' | 'related_rail' | 'right_rail' | 'direct_or_external'
  "context" text NOT NULL DEFAULT '',        -- e.g. category slug, week key '2026-W49', or ''
  "hits" integer NOT NULL DEFAULT 0,
  PRIMARY KEY ("product_id", "day", "kind", "surface", "context")
);
CREATE INDEX "product_surface_daily_product_day_idx" ON "product_surface_daily" ("product_id", "day");

-- 2. Head-to-Head Comparison Rollup (/compare/[a]-vs-[b])
CREATE TABLE "product_compare_daily" (
  "product_id" uuid NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "rival_id" uuid NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "day" text NOT NULL,
  "views" integer NOT NULL DEFAULT 0,
  "clicks" integer NOT NULL DEFAULT 0,
  "rival_clicks" integer NOT NULL DEFAULT 0,
  PRIMARY KEY ("product_id", "rival_id", "day")
);
CREATE INDEX "product_compare_daily_product_day_idx" ON "product_compare_daily" ("product_id", "day");
```

#### Maker UTM Settings (Zero-Migration Storage in `product_details.data`)
Store per-product outbound attribution config inside existing `product_details.data` (non-breaking JSONB, stripped from public raw fields or projected cleanly):
```ts
type UtmSettings = {
  utmEnabled?: boolean;        // default: true
  utmSource?: string;          // default: 'launchboard'
  utmCampaign?: string;        // optional override; defaults to product.slug or compare pair
};
```

---

### 9.2. URL Builder & Surface Attribution (`lib/attribution.ts`)

Create a pure, unit-tested helper `lib/attribution.ts`:

```ts
export const DISCOVERY_SURFACES = [
  'weekly_board',
  'product_hero',
  'category_hub',
  'catalog_search',
  'alternatives_hub',
  'compare_page',
  'taxonomy_hub',
  'related_rail',
  'right_rail',
  'direct_or_external',
] as const;

export type DiscoverySurface = (typeof DISCOVERY_SURFACES)[number];

export function buildAttributedUrl(
  rawUrl: string,
  opts: {
    surface: DiscoverySurface;
    slug: string;
    context?: string;
    utmEnabled?: boolean;
    utmSource?: string;
    utmCampaign?: string;
  },
): string
```

#### Design rules for `buildAttributedUrl`:
1. **Strict URL safety:** Parse with `new URL(rawUrl)`. Only allow `http:` / `https:`. Preserve existing search params (`?ref=existing`) and `#hash` fragments cleanly (`url.searchParams.set(...)`).
2. **Never clobber maker-defined UTMs:** If `rawUrl` already defines `utm_source`, keep the maker's `utm_source` (or only fill missing `utm_medium` / `utm_content`).
3. **Standardized parameter mapping:**
   - `utm_source`: `opts.utmSource || 'launchboard'`
   - `utm_medium`: `opts.surface` (e.g., `weekly_board`, `compare_page`, `product_hero`)
   - `utm_campaign`: `opts.utmCampaign || (opts.surface === 'compare_page' && opts.context ? opts.context : opts.slug)`
   - `utm_content`: optional context (e.g., `category:dev-tools` or `week:2026-W49`, sanitized & capped at 60 chars).
4. **Opt-out clean:** If `opts.utmEnabled === false`, return `rawUrl` unchanged.
5. **Fix `ProductComparison.tsx` immediately:** Replace the raw string template `${productA.website}?utm_source=...` with `buildAttributedUrl(...)`, add `data-product-slug`, `data-track="website"`, `data-surface="compare_page"`, `data-context={`${productA.slug}-vs-${productB.slug}`}`, and respect `LISTING_LINK_REL` / `badgeFollowed`.

---

### 9.3. Surface Detection & Client Tracker Upgrade (`components/ProductTracker.tsx` + `app/api/events/route.ts`)

1. **Tag every surface declaratively on the anchor (`data-surface`, `data-context`):**
   - `HomeLeaderboard.tsx`: `data-surface="weekly_board"`, `data-context={`${week.year}-W${week.week}`}`
   - `ProductRow.tsx`: accept optional `surface?: DiscoverySurface` and `context?: string` props (defaulting via route or component caller: `CatalogPage.tsx` passes `category_hub`, `alternatives_hub`, `taxonomy_hub`, `catalog_search`; `app/products/[slug]/page.tsx` passes `related_rail`; `Leaderboard.tsx` passes `weekly_board`).
   - `app/products/[slug]/page.tsx`: `data-surface="product_hero"`, `data-context={product.launchWeek}`.
   - `ProductComparison.tsx`: `data-surface="compare_page"`, `data-context={`${productA.slug}-vs-${productB.slug}`}`.
   - `RightRail.tsx`: tag product links with `?from=right_rail` or `sessionStorage`/referrer detection when navigating internally to `/products/[slug]`.
2. **Classify incoming listing view surfaces cleanly (without polluting canonical URLs!):**
   - On `/products/[slug]` (`ProductTracker`), determine the entry surface from:
     1. `document.referrer` (same-origin path parser: `/categories/foo` -> `category_hub:foo`, `/alternatives/bar` -> `alternatives_hub:bar`, `/compare/a-vs-b` -> `compare_page:a-vs-b`, `/week/2026/49` or `/` -> `weekly_board`, `/products?...` -> `catalog_search`; external referrer matching `product.website` hostname -> `badge_referral`).
     2. Or `utm_medium=badge` / `via=badge` if the maker uses the optional badge attribution variant.
     3. Fallback -> `direct_or_external`.
3. **Click-time UTM application without breaking SSR canonical `href`:**
   - Keep `href={product.website}` clean in SSR HTML so search engines and scrapers see the canonical destination URL.
   - Pass `data-utm-url={attributedUrl}` (only when `utmEnabled !== false`), or compute via `buildAttributedUrl` on `pointerdown` / `click` / `auxclick` inside `WebsiteClickTracker` right before navigation, OR update `href` on mouseenter/focus/pointerdown (restoring or preserving clean SSR HTML). Updating on `onPointerDown` / `onMouseEnter` or handling click safely ensures even middle-click ("Open in new tab") carries the attributed UTM URL while initial SSR HTML stays 100% canonical!
4. **Upgrade `POST /api/events` (`app/api/events/route.ts`):**
   - Accept optional validated `surface` (enum `DISCOVERY_SURFACES`), `context` (sanitized `^[a-z0-9:_-]{0,80}$`), and `comparePair` (`[slugA, slugB]`).
   - Keep the existing `product_events` unique daily insert unchanged so `views` and `clicks` remain backwards-compatible.
   - In parallel (or via `after()`), upsert `product_surface_daily` (and `product_compare_daily` when `surface === 'compare_page'` and valid `rivalSlug` is present), using an in-memory per-visitor/surface burst guard (e.g., max 1 hit per `(visitorHash, productId, kind, surface)` per 5 minutes) so accidental double-clicks don't inflate surface hits.

---

### 9.4. Workspace Analytics & Maker Controls (`components/WorkspacePage.tsx`)

Upgrade `/dashboard/analytics` and `/dashboard/products/[id]/edit`:

1. **Surface Attribution Breakdown Card (`/dashboard/analytics`):**
   - Table & horizontal progress bars showing each surface (`Product Page Hero`, `Weekly Board`, `Compare Pages`, `Alternatives`, `Categories`, `Catalog & Search`, `Badge Referrals`):
     - `Views` · `Website Clicks` · `Surface CTR` · `% Share of Clicks`.
2. **Comparison & Rivals Panel (`/dashboard/analytics`):**
   - Lists top comparison pairings involving the maker's product (`/compare/a-vs-b`), comparison views, your outbound clicks, and click-share %, plus direct links to view/share each comparison URL.
3. **Badge Referral ROI Stat:**
   - Inside `/dashboard/analytics` and `ListingBadge.tsx`, show `Visitors sent from your badge → listing` alongside the backlink verification status (`badgeValid`).
4. **Outbound Attribution Settings & Live UTM Tester (`/dashboard/products/[id]/edit` & `/dashboard/analytics`):**
   - Toggle: **Append UTM parameters on human clicks** (ON by default; SSR HTML stays canonical).
   - Optional overrides: `utm_source` (default `launchboard`) and `utm_campaign` (default product slug).
   - Live preview box showing exact resulting links for Weekly Board, Product Hero, and Compare Pages.
5. **Expanded CSV Export (`WorkspaceWidgets.tsx`):**
   - Add surface breakdown rows or per-surface click columns (`Hero clicks`, `Board clicks`, `Category clicks`, `Compare clicks`, `Badge referrals`) into `AnalyticsExport`.

---

## 10. Phased Implementation Plan (Feature 2)

### Phase 1: Pure Attribution Library & Bug Fixes
- **Files:**
  - `lib/attribution.ts` — `DISCOVERY_SURFACES`, `buildAttributedUrl`, `classifyInternalReferrer`, `sanitizeContext`.
  - `tests/attribution.test.ts` — Unit tests covering URLs with existing query strings/hashes, existing `utm_*` preservation, invalid URL safety, `utmEnabled: false`, and referrer classification.
  - Fix `components/ProductComparison.tsx` to use `buildAttributedUrl`, add `data-product-slug` / `data-surface="compare_page"`, and honor `LISTING_LINK_REL` / `badgeFollowed`.

### Phase 2: Schema Migration & Surface Ingestion
- **Files:**
  - `lib/db/schema.ts` + `drizzle/0007_surface_attribution.sql` (`product_surface_daily`, `product_compare_daily`).
  - `app/api/events/route.ts` — Validate `surface`, `context`, `rivalSlug`, `websiteHostname`; maintain `product_events` uniqueness while upserting `product_surface_daily` and `product_compare_daily` (with 5-min per-visitor-surface dedup).
  - `components/ProductTracker.tsx` — Capture referrer surface / badge referral on `view` and surface/context/UTM on `click` + `auxclick`.
  - Tag `surface` & `context` on `HomeLeaderboard.tsx`, `ProductRow.tsx`, `CatalogPage.tsx`, `Leaderboard.tsx`, and `app/products/[slug]/page.tsx`.

### Phase 3: Maker UTM Controls & Analytics UI
- **Files:**
  - `components/ProductForm.tsx` + `lib/actions/products.ts` — Persist optional `utmEnabled`, `utmSource`, `utmCampaign` in `product_details.data` (defaulting to enabled).
  - `lib/directory-data.ts` — Add `surfaceAnalytics(userId, days, productId)` and `compareAnalytics(userId, days, productId)`.
  - `components/WorkspacePage.tsx` + `components/WorkspaceWidgets.tsx` — Render **Traffic by Surface**, **Comparison Head-to-Head Insights**, **Badge Referral ROI**, **UTM Link Previewer**, and expanded CSV export.
  - Optional: update `badgeMarkup` in `lib/backlinks.ts` (keep `inspectBacklink` destination matching query-agnostic, as `destination()` in `lib/backlinks.ts:6` already strips query strings via `u.origin + u.pathname`!).

### Phase 4: Verification
1. `npm run typecheck` and `npm test` (including `tests/attribution.test.ts` and `tests/backlinks.test.ts`).
2. `scripts/verify-attribution.ts` against local server:
   - Verify SSR `href` on `/products/[slug]` and `/` stays clean canonical (`product.website`), while click attribution builds valid UTM URLs without breaking existing `?query=1#hash` URLs.
   - Verify `/compare/[a]-vs-[b]` clicks increment both `product_events`, `product_surface_daily` (`compare_page`), and `product_compare_daily`.
   - Verify `product_surface_daily` rejects unknown surface names (`400`) and unpublished/draft slugs (`200` no-op or `404`, never exposing private products).
3. Sequential `npm run build` following `BUILD_STATUS.md` low-memory flags.

---

## 11. Key Risks & How to Tackle Them (Feature 2)

| Risk | Mitigation |
| --- | --- |
| **UTM params breaking maker websites that have strict routing or existing query strings** | Construct URLs strictly via `new URL()`, preserve existing params and `#hash`, never overwrite maker-defined `utm_*` params, and provide an immediate `utmEnabled: false` toggle in `ProductForm`. |
| **Diluting SEO backlink equity with parameterized `href`s** | Keep SSR `href={product.website}` clean in server-rendered HTML, JSON-LD `sameAs`, and Markdown; apply UTMs only on interactive human pointer/click events (or via explicit `data-utm-url`). |
| **Breaking `inspectBacklink` if badge links add `?via=badge`** | Verified in `lib/backlinks.ts:6`: `destination()` already strips search params (`u.origin + u.pathname.replace(/\/+$/, '')`), so `?via=badge` on badge links will never break backlink verification. Still cover with a regression test in `tests/backlinks.test.ts`. |
| **`noreferrer` stripping `Referer` for makers who turn UTMs off** | Document clearly in the UTM settings UI: when UTM attribution is disabled, `rel="noopener noreferrer"` strips `Referer`; keep UTMs ON by default for human clicks or consider `rel="noopener"` on ordinary verified listings where allowed by policy. |
| **Double-click inflation on surface counters** | Enforce a short-window deduplication key (`visitorHash + productId + kind + surface`) before incrementing `product_surface_daily.hits`. |

---

# Part III — Feature 3: Dynamic Rank Proof, Badge Studio & Launch Kit

> **Goal:** Turn every approved launch into **portable, verifiable social proof and ready-to-publish distribution assets**—so makers walk away with dynamic rank/rating/AI-ready badges, downloadable social milestone cards, immutable launch-week proof, and a pre-filled launch day press & copy kit.

---

## 12. Deep Codebase Investigation & Current Gaps (Feature 3)

Inspecting the existing badge, OG card, rank query, voting, and sharing code in `scrolllaunch-clone` reveals five major missed opportunities:

### What already exists
- **Badge SVG endpoint (`app/api/badge/[slug]/route.ts`) & `components/ListingBadge.tsx`:**
  - Returns one hardcoded `220x56` dark SVG (`"LISTED ON Launchboard"`).
  - `ListingBadge.tsx` embeds this static badge on `/products/[slug]` (inside an accordion), `/dashboard/products/[id]/edit`, and `/dashboard/products/[id]/status` (marked `required` for free `scrolllaunch-v1` submissions).
- **Social card (`app/api/product-card/[slug]/route.tsx`):**
  - Renders a basic `1200x630` `ImageResponse` showing only `Launchboard · pricingLabel`, `name`, `tagline`, and `categories`.
- **Rank & week mechanics (`lib/db/queries.ts`, `lib/db/writes.ts`, `lib/weeks.ts`, `lib/launch-policy.ts`):**
  - `getProductBySlug` (`lib/db/queries.ts:362-369`) computes `rank` inside the product's latest launch week using `row_number() over(order by l.premium desc, l.seed_upvotes + (select count(*) from votes where launch_id=l.id) desc, p.name asc)`.
  - `castVote` (`lib/db/writes.ts:34-35`) checks `(l.year, l.week) <= (current_isoyear, current_iso_week)`.
- **Sharing & press tools (`components/ProductShareButton.tsx`, `lib/local-tools.ts`, `app/api/widget/route.ts`):**
  - `ProductShareButton.tsx` only offers Copy Link, Share on X, and Share on LinkedIn on the public listing page.
  - `lib/local-tools.ts:36` (`press-kit-generator`) requires makers to manually re-type all their product facts in `/tools/press-kit-generator`.

### Critical gaps found
1. **Static, zero-proof badge:** `/api/badge/[slug]` displays no product name, no upvote count, no review rating, no weekly rank (`#1`, `#2`, `#3`, `Top 5`), and no theme (`light`, `dark`, `gold`). Makers have little incentive to keep it on their homepage after approval.
2. **Historical weekly ranks are not immutable (`castVote` drift risk):** Because `castVote` allows votes on any week `<= current ISO week` (`lib/db/writes.ts:35`), a product that finished Week 48 at `#1` can silently drop to `#2` months later if another listing receives late votes. Any `"#1 Launch of Week 48"` badge or certificate becomes unreliable unless final weekly standings are snapshotted at week close.
3. **Underpowered OG & social cards:** `/api/product-card/[slug]` omits the product logo, launch week badge, upvote counter, star rating, and square (`1080x1080`) / milestone card variants makers actually download for X, LinkedIn, and Product/Release announcements.
4. **No automated Launch Kit in the maker workspace:** On launch day (`/dashboard/products/[id]/status`), the maker already gave Launchboard `tagline`, `description`, `problem`, `solution`, `unique`, `useCases`, `pricingLabel`, `startingPrice`, `logo`, and `screenshots`—yet the dashboard gives them **zero** ready-to-post social announcements, press-kit Markdown downloads, or visual asset bundles.
5. **No milestone celebration loop:** `lib/actions/workspace.ts:27` already defines `preferences` keys (`upvotes`, `rankings`, `digest`, `updates`), yet nothing notifies the maker when their launch week opens, when they hit Top 3, or when a week closes with a final rank.

---

## 13. How to Beat 2027 Competitors (Feature 3)

Most directories offer one generic `"Featured on X"` SVG—or gate `"#1 Product of the Day"` badges behind an upsell without verifying rank integrity. Launchboard can set the 2027 bar by making proof **tamper-resistant, multi-format, and zero-effort**:

1. **Immutable Launch-Week Rank Snapshots + Live Upvote Separation:**
   - Freeze each ISO week's official leaderboard outcome (`final_rank`, `final_upvotes`, `finalized_at`) once `weekStart(shiftWeek(week, 1)) <= now`.
   - Votes cast *after* a week closes still increment **all-time community upvotes** on `/products/[slug]` (or weekly voting stays open only during the active week while all-time appreciation remains separate), **without ever mutating the closed week's official `#1 / #2 / #3` rank**.
   - Every rank badge links to a verifiable `#launch-record` / `/week/[year]/[week]` anchor showing the immutable final rank and week dates.
2. **Server-Verified Multi-Variant Badge Studio (`/api/badge/[slug]`):**
   - Makers customize **Variant** + **Theme** (`dark`, `light`, `gold`) right inside `ListingBadge.tsx`, while eligibility is strictly enforced server-side (a maker cannot fake `?variant=rank` as `#1` because `/api/badge/[slug]` reads their actual DB rank/rating/readiness):
     - `listed` *(all approved)*: `LISTED ON Launchboard` + live upvotes (`▲ 42`)
     - `rank` *(once launched)*: `#1 Product · Week 48` (or `Live #2 · Week 49` while week is active, `Featured · Week 48` if outside Top 10)
     - `rating` *(unlocked when `reviewCount >= 1`)*: `★ 4.9 / 5 · 12 Reviews on Launchboard`
     - `ai-ready` *(unlocked when Feature 1 `total_score >= 85`)*: `AI-Ready Verified · Launchboard`
3. **Milestone PNG Generator & Logo-Rich OG Cards (`/api/product-card/[slug]`):**
   - Upgrade the default `1200x630` OG card to include the product's logo, rank pill (if `rank <= 5` or launched), upvote count, and review rating when present.
   - Add downloadable **Milestone Social Cards** (`?variant=milestone&format=wide` `1200x630` and `format=square` `1080x1080`) with crisp typography, trophy/rank callout, and `"Download PNG"` directly in `/dashboard/products/[id]/status`.
4. **Zero-Effort Launch & Press Kit Generator (`lib/launch-kit.ts`):**
   - Automatically synthesize **strictly factual** (zero fabricated claims) copy-ready assets from `productFacts(product, extra)`:
     - **Launch-Day X / Twitter Post & 4-Part Thread** (Hook from `tagline` + `problem` -> How it works from `solution` + `useCases` -> Differentiator & pricing -> Launchboard CTA + `url`)
     - **LinkedIn Launch Post** (founder story framing + problem/solution + pricing transparency)
     - **Short Community Blurb** (Indie Hackers / Slack / Discord / Changelog snippet)
     - **Downloadable Press Kit (`.md`)** reusing `productMarkdown(facts)` + review quotes + official logo & screenshot URLs + embed badge HTML.
5. **Milestone Notifications (`notifications` + `email_outbox`):**
   - Trigger in-app notifications when:
     - Launch week opens (Monday 00:00 UTC): *"Your launch week is live! Grab your Launch Kit and share your page."*
     - First review received: *"You earned your first review—your Ratings SVG badge is now unlocked."*
     - Week finalized in Top 5: *"Week 48 closed: [Product] finished #[rank]! Download your permanent milestone card."*

---

## 14. Architecture & Technical Design (Feature 3)

### 14.1. Database Schema (`lib/db/schema.ts` + `drizzle/0008_rank_snapshots.sql`)

Add immutable snapshot columns to `launches` (all nullable so existing rows migrate cleanly without downtime):

```sql
ALTER TABLE "launches"
  ADD COLUMN "final_rank" integer,
  ADD COLUMN "final_upvotes" integer,
  ADD COLUMN "finalized_at" timestamp with time zone;

CREATE INDEX "launches_week_finalized_idx" ON "launches" ("year", "week", "finalized_at");
```

#### Lazy + Atomic Week Finalization (`lib/launch-snapshots.ts`)
- `isWeekClosed(year, week, now = new Date())`: returns `true` when `weekStart(shiftWeek({ year, week }, 1)).getTime() <= now.getTime()`.
- `ensureWeekFinalized(year, week)`:
  - If `!isWeekClosed(year, week)`, return immediately (live dynamic ranking applies).
  - If closed and any `launches` row for `(year, week)` has `final_rank IS NULL`, run an atomic SQL `UPDATE` using the exact canonical ranking order (`l.premium desc, l.seed_upvotes + count(votes) desc, p.name asc`) where `final_rank IS NULL`:
    - Sets `final_rank`, `final_upvotes`, and `finalized_at = now()`.
  - Optional: also queue Top-5 milestone `notifications` inside an idempotent check (e.g., `notifications` lookup or `milestone_notified_at` guard) so notifications fire at most once per launch.
- Update `getProductBySlug` and `getBoard` (`lib/db/queries.ts`) to prefer `coalesce(l.final_rank, dynamic_rank)` once a week is finalized, while continuing to display live `upvotes` (or clearly labelling `Final rank #N · Week X` vs `Current upvotes`).

---

### 14.2. Dynamic SVG Badge API (`app/api/badge/[slug]/route.ts` + `lib/launch-badges.ts`)

- **Query parameters:**
  - `variant`: `'listed' | 'rank' | 'rating' | 'ai-ready'` (defaults to `'listed'`)
  - `theme`: `'dark' | 'light' | 'gold'` (defaults to `'dark'`)
- **Server-side eligibility enforcement:**
  - Query approved product + `latestYear`/`latestWeek`, `finalRank` (or live rank), `upvotes`, `reviewCount`, `reviewRatingAvg`, and Feature 1 `product_readiness_audits.total_score`.
  - If `variant === 'rank'` for an unlaunched/future week -> gracefully render `LAUNCHING SOON · Week X`.
  - If `variant === 'rank'` for an active/closed week -> render `#1 PRODUCT · Week 48` (ranks 1–3 get gold/silver/bronze medal accents; 4–10 get `TOP 10 · Week 48`; >10 get `LAUNCHED · Week 48` + `▲ upvotes`).
  - If `variant === 'rating'` and `reviewCount === 0` -> fall back to `listed` variant (never fabricate a rating).
  - If `variant === 'ai-ready'` and `(total_score ?? 0) < 85` -> fall back to `listed` variant.
- **Security & Caching:**
  - Escape all dynamic text via `escapeMarkup()` (`lib/backlinks.ts`).
  - Keep strict headers: `content-type: image/svg+xml; charset=utf-8`, `content-security-policy: default-src 'none'; style-src 'unsafe-inline'; sandbox`, `x-content-type-options: nosniff`, `cache-control: public, max-age=0, s-maxage=300, stale-while-revalidate=600`.
  - Add `badgeMarkupVariant(...)` in `lib/backlinks.ts`—keeping the `<a>` `href` pointed to `/products/${slug}` (or `/products/${slug}?via=badge` for Feature 2 integration; `inspectBacklink` already strips query strings).

---

### 14.3. Upgraded Social & Milestone Cards (`app/api/product-card/[slug]/route.tsx`)

- **Query parameters:**
  - `variant`: `'og' | 'milestone'` (default `'og'`)
  - `format`: `'wide' | 'square'` (`1200x630` vs `1080x1080`, default `'wide'`)
  - `download`: `'1'` (adds `content-disposition: attachment; filename="${slug}-launchboard-card.png"`)
- **Visual Upgrades & Reliability:**
  - Embed the product's logo safely:
    - If `product.logoUrl` is a `data:image/(png|jpeg|webp)` URI (within existing `MAX_IMAGE_LENGTH`), pass directly.
    - If it's an `https://` URL, fetch via `safeFetch(..., { binary: true, timeout: 2500, maxBytes: 300_000 })` with an immediate fallback to a crisp monogram tile (`product.name.slice(0, 2).toUpperCase()`) so slow third-party images never crash `ImageResponse`.
  - Render verified social-proof pills at the bottom:
    - Rank pill (`#1 of Week 48` / `Top 5 · Week 48`) when launched
    - Upvote pill (`▲ 84 upvotes`)
    - Review pill (`★ 4.9 (12)`) when `reviewCount > 0`
    - `AI-Ready` badge when Readiness Score >= 85 (tie-in with Feature 1)
- **Cache safety:** Set `cache-control: public, max-age=0, s-maxage=300, stale-while-revalidate=600`.

---

### 14.4. Pre-Filled Launch & Press Kit (`lib/launch-kit.ts` & `components/workspace/LaunchKit.tsx`)

Create a pure deterministic generator `buildLaunchKit(facts: PublicProductFacts, rankInfo: { rank: number; final: boolean; launchWeek: string; readinessScore?: number })`:
- Returns structured copy blocks:
  - `xSingle`: concise launch announcement under 280 chars with tagline, key use case, and URL.
  - `xThread`: 4-post structured thread (`1/ Hook`, `2/ Problem -> Solution`, `3/ Key Capabilities & Pricing`, `4/ Try it & support on Launchboard`).
  - `linkedinPost`: structured narrative post using `problem`, `solution`, `differentiator`, `audience`, and pricing.
  - `communityBlurb`: short markdown blurb for Slack/Discord/Indie Hackers/changelogs.
  - `pressKitMarkdown`: full `.md` file combining `productMarkdown(facts)`, official rank/review summary, logo/screenshot links, and embeddable badge HTML.
- **Strict truthfulness rule:** Only format fields the maker actually provided; omit empty sections rather than inventing quotes, metrics, or user counts.

---

### 14.5. Workspace & Public UI Integration

1. **Upgraded `components/ListingBadge.tsx` -> Badge Studio:**
   - Interactive Variant selector (`Listed`, `Weekly Rank`, `Community Rating`, `AI-Ready`) + Theme selector (`Dark`, `Light`, `Gold`) with instant live SVG preview, lock hints on unearned variants (*"Get 1 review to unlock Rating badge"*), copyable HTML & Markdown snippets, and existing `Check backlink` tester.
2. **New `components/workspace/LaunchKit.tsx` on `/dashboard/products/[id]/status` (and linked from `/dashboard/products`):**
   - Displays **Launch Milestone Card** preview (`1200x630` and `1080x1080` toggle + `Download PNG` button).
   - Displays **Tabbed Copy Kit** (`X Thread`, `LinkedIn`, `Community Blurb`, `Press Kit .md`) with 1-click Copy & `.md` download.
   - Displays **Official Launch Record** summary (`Week 48 · Final Rank #2 · 84 upvotes · Verified link`) once live/closed.
3. **Public Proof Anchor (`app/products/[slug]/page.tsx`):**
   - Add an explicit `#launch-record` badge/call-out on the product hero showing whether the launch week rank is `Finalized` (week closed) or `Live` (week in progress), linking directly to `/week/[year]/[week]`.

---

## 15. Phased Implementation Plan (Feature 3)

### Phase 1: Pure Launch Kit, Badge SVG Engine & Rank Snapshot Logic
- **Files:**
  - `lib/db/schema.ts` + `drizzle/0008_rank_snapshots.sql` (`final_rank`, `final_upvotes`, `finalized_at` on `launches`).
  - `lib/launch-snapshots.ts` — `isWeekClosed`, `ensureWeekFinalized`, `getLaunchProof`.
  - `lib/launch-badges.ts` — Pure SVG renderer for `listed`, `rank`, `rating`, `ai-ready` across `dark`, `light`, `gold` themes with strict XML escaping.
  - `lib/launch-kit.ts` — Deterministic social post & Markdown press-kit builder from `PublicProductFacts`.
  - `tests/launch-badges.test.ts` & `tests/launch-kit.test.ts` — Unit tests covering XSS escaping, theme/variant fallbacks, week-close boundary (`ISO` year-end transitions), and omission of missing optional fields.

### Phase 2: Endpoints & Query Integration
- **Files:**
  - `app/api/badge/[slug]/route.ts` — Wire `lib/launch-badges.ts` + live/finalized rank, reviews, and readiness score.
  - `app/api/product-card/[slug]/route.tsx` — Add safe logo embedding, rank/upvote/rating pills, `?variant=milestone`, `?format=square`, and `?download=1`.
  - `lib/db/queries.ts` — Update `getProductBySlug` and `getBoard` to call `ensureWeekFinalized` for closed weeks and read `final_rank` when present.
  - `lib/backlinks.ts` — Add `badgeMarkupVariant` helper while keeping `inspectBacklink` backwards-compatible.

### Phase 3: Workspace Studio, Launch Kit UI & Notifications
- **Files:**
  - `components/ListingBadge.tsx` — Upgrade into interactive Badge Studio (variant + theme picker + unlock hints + Markdown/HTML embed copy).
  - `components/workspace/LaunchKit.tsx` — Social milestone PNG preview/download + tabbed pre-filled social copy & press-kit `.md` download.
  - `app/dashboard/products/[id]/status/page.tsx` & `app/dashboard/products/[id]/edit/page.tsx` — Render `LaunchKit` and upgraded `ListingBadge` for approved/scheduled products.
  - `app/products/[slug]/page.tsx` — Surface finalized vs. live rank label linking to `/week/[year]/[week]`.

### Phase 4: Verification
1. `npm run typecheck` and `npm test` (all existing + `launch-badges.test.ts`, `launch-kit.test.ts`, `launch-badge.test.ts`, `backlinks.test.ts`).
2. `scripts/verify-launch-proof.ts` against local server:
   - Verify closed ISO week ranks are snapshotted into `launches.final_rank` and remain invariant after subsequent votes.
   - Verify `/api/badge/[slug]` rejects forged rank/rating variants when ineligible (falls back cleanly to `listed`) and passes CSP/XSS checks.
   - Verify `/api/product-card/[slug]?variant=milestone&format=square&download=1` returns HTTP 200 `image/png` even if a product's external logo times out (monogram fallback).
3. Sequential `npm run build` following `BUILD_STATUS.md` low-memory guidance.

---

## 16. Key Risks & How to Tackle Them (Feature 3)

| Risk | Mitigation |
| --- | --- |
| **SVG XSS via crafted product names or parameters** | Strictly validate `variant`/`theme` against allowlists, escape every interpolated value with `escapeMarkup()`, and keep `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; sandbox` on `/api/badge/[slug]`. |
| **Slow or broken external `logoUrl` stalling `ImageResponse` OG cards** | Fetch remote logos with `safeFetch` using a tight `2500ms` timeout and `300 KB` limit, falling back cleanly to a two-letter monogram avatar on any timeout, redirect failure, or unsupported MIME type. |
| **Makers forging `#1` badges via URL tampering** | `/api/badge/[slug]` and `/api/product-card/[slug]` never accept rank, upvotes, or rating from query params—all numbers are read server-side from Postgres. |
| **Historical rank shifts on closed weeks** | Freeze `final_rank` / `final_upvotes` once `isWeekClosed(year, week)` is true so badges and launch records stay permanently accurate. |
| **Thin listings producing empty/awkward launch copy** | `buildLaunchKit` adapts gracefully when `problem`/`solution`/`unique` are absent—and links straight back to the Feature 1 Readiness Score checklist so makers see how filling those fields upgrades their Launch Kit too. |

---

## 17. Combined 2027 Impact (Features 1 + 2 + 3)

Together, **Features 1, 2, and 3** turn Launchboard into an end-to-end **developer output engine** that competitors cannot easily match:
- **Feature 1 (AI Visibility & Readiness):** Proves AI/agent discovery (`/api/md`, `/api/mcp`, AI search bots) and tells the maker how to score 90+ on both Launchboard and their own site.
- **Feature 2 (Attributed Traffic & Surface Breakdown):** Proves human ROI across every Launchboard surface, comparison pairing, and inbound badge—and delivers clean UTMs directly into the maker's GA4/Plausible.
- **Feature 3 (Dynamic Rank Proof & Launch Kit):** Converts that launch into permanent, tamper-resistant badges, downloadable milestone cards, and ready-to-publish social/press assets the developer uses everywhere online—which in turn drives more backlinks and return traffic back to Launchboard.

---

# Part IV — Feature 4: Real Directory Fulfillment & Self-Serve Backlink Tracker

> **Goal:** Replace opaque `"status: requested"` placeholders with a **transparent, verifiable directory distribution workspace**—giving both done-for-you customers and DIY free submitters live URL tracking, automated dofollow/HTTP verification, and downloadable proof reports.

---

## 18. Deep Codebase Investigation & Current Gaps (Feature 4)

### What already exists
- **Placement request table (`lib/db/schema.ts:252-260`):** `serviceRequests` stores `{ id, userId, service, website, note, status, createdAt }`.
- **Submission action (`lib/actions/workspace.ts:68-78`):** `requestService` validates `service`, `website`, and `note`, then inserts a single row with `status = 'requested'`.
- **Maker UI (`components/WorkspacePage.tsx:49-52`, `components/workspace/DistributionPlans.tsx`):** `/dashboard/directory-submissions` displays three plans (`directories-starter`, `directories-pro`, `directories-premium`), a 4-column request table (`Request`, `Website`, `Status`, `Requested`), and `ServiceForm`.
- **Reference directory catalog (`lib/resources.ts:14-32`):** 17 curated directories (`Chrome Web Store`, `Google Business Profile`, `SourceForge`, `G2`, `Capterra`, `Product Hunt`, etc.) with `dr`, `pricing`, `dofollow`, `category`, `url`, and `slug`.
- **Admin panel (`app/admin/*`):** Has `email`, `newsletter`, `notifications`, and `products`, **but no admin screen or action for viewing or fulfilling `service_requests`**.

### Critical gaps found
1. **Zero deliverable output on `service_requests`:** A maker who submits a distribution request sees only `requested` forever—no target directory list, no live listing URLs, no status per directory (`queued` / `submitted` / `live` / `rejected`), and no proof of backlink type.
2. **No admin fulfillment workflow:** Admins currently have no UI in `/admin` to inspect incoming `service_requests`, update request status (`reviewing`, `in_progress`, `completed`), or log individual submitted/live directory URLs.
3. **No automated live-link verification:** Launchboard already has SSRF-safe `safeFetch` (`lib/safe-fetch.ts`) and `inspectBacklink` (`lib/backlinks.ts`), yet nothing verifies whether a submitted external directory page actually returns HTTP 200 and links back to the maker's `website` (`dofollow` vs `nofollow`).
4. **No free DIY value on `/dashboard/directory-submissions`:** Makers who don't request a paid package have zero tools to track their own manual submissions across the 17+ `/directories` catalog entries, even though `/directories` explicitly tells them to *"Keep a record of the published URL and measure useful visits"* (`components/CatalogPage.tsx:41`).

---

## 19. How to Beat 2027 Competitors (Feature 4)

Traditional directory submission agencies and tools dump a static spreadsheet at the end of 2–4 weeks—often filled with unverified pending links, `404`s, or `nofollow` profiles. Launchboard can dominate 2027 by offering **live, self-verifying distribution tracking**:

1. **Per-Directory Deliverable Ledger (`service_deliverables`):**
   - Break every campaign into individual directory rows with real-time progress bar (`12 / 60 live · 8 submitted · 40 queued`), live URLs, account notes, and exact link verification (`HTTP 200 · Dofollow confirmed`).
2. **One-Click Live Link & Dofollow Verifier (Reusing `safeFetch` + `inspectBacklink`):**
   - For any deliverable with a `live_url`, verify server-side that the external page is reachable (`200`) and inspect whether an `<a href>` to the maker's `website` exists and whether it carries `rel="nofollow"` / `ugc` / `sponsored`—displaying a timestamped verification badge (`Verified Oct 30 · Dofollow`).
3. **Free DIY Submission Tracker (Product-Led Hook):**
   - Let *every* signed-in maker link one of their Launchboard products to a personal **DIY Directory Checklist** seeded from `lib/resources.ts` (`directories`), mark directories as `To submit` / `Submitted` / `Live`, paste their live URL, run the automated backlink check, and export their progress—naturally converting overwhelmed makers into `Starter` / `Pro` / `Premium` requests.
4. **Exportable Proof Report (CSV + Shareable Read-Only Proof Token):**
   - Makers can export a clean CSV (`Directory`, `DR Snapshot`, `Status`, `Live URL`, `Verified Link Type`, `Verified At`) or copy a read-only proof summary for co-founders/clients/investors.
5. **Dedicated Admin Fulfillment Desk (`/admin/requests`):**
   - Admins can view all `service_requests`, update overall status/scope note, bulk-import or add deliverables, and trigger maker notifications when milestones go live.

---

## 20. Architecture & Technical Design (Feature 4)

### 20.1. Database Schema (`lib/db/schema.ts` + `drizzle/0009_directory_fulfillment.sql`)

```sql
-- Extend service_requests with optional product link and scope/progress metadata
ALTER TABLE "service_requests"
  ADD COLUMN "product_id" uuid REFERENCES "products"("id") ON DELETE SET NULL,
  ADD COLUMN "target_count" integer NOT NULL DEFAULT 0,
  ADD COLUMN "admin_summary" text NOT NULL DEFAULT '';

-- Individual directory submission deliverables (supports BOTH managed requests AND DIY tracking)
CREATE TABLE "directory_submissions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL,
  "request_id" uuid REFERENCES "service_requests"("id") ON DELETE CASCADE, -- NULL = DIY tracker entry
  "product_id" uuid REFERENCES "products"("id") ON DELETE CASCADE,
  "directory_slug" text,                       -- optional match to lib/resources.ts
  "directory_name" text NOT NULL,
  "directory_url" text NOT NULL,
  "reference_dr" integer,                      -- clearly labelled dated snapshot if from catalog
  "status" text NOT NULL DEFAULT 'queued',     -- 'queued' | 'submitted' | 'live' | 'rejected' | 'needs_info'
  "live_url" text,
  "link_found" boolean,
  "link_followed" boolean,
  "verified_at" timestamp with time zone,
  "note" text NOT NULL DEFAULT '',
  "submitted_at" timestamp with time zone,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
CREATE INDEX "directory_submissions_user_idx" ON "directory_submissions" ("user_id", "request_id");
CREATE INDEX "directory_submissions_request_idx" ON "directory_submissions" ("request_id");
```

### 20.2. Link Verifier (`app/api/deliverables/[id]/verify/route.ts`)
- Auth check: `row.userId === user.id || isAdmin(user)`.
- Rate limit: 60-second cooldown per `deliverableId` + max 1,000 entries in memory (matching `app/api/backlink/[slug]/route.ts`).
- Validates `row.liveUrl` and target product/request `website` via `safeFetch(liveUrl, 0, { timeout: 8000, maxBytes: 5_000_000 })`.
- Runs `inspectBacklink(page.body, page.url, targetWebsite, String(page.headers['x-robots-tag'] ?? ''))` (`lib/backlinks.ts` — already strips query strings and checks `nofollow`/`ugc`/`sponsored` and page-level robots!).
- Updates `link_found`, `link_followed`, `verified_at = now()`, and returns verification result JSON.

### 20.3. Maker & Admin UI
1. **Maker Workspace (`/dashboard/directory-submissions` + `/dashboard/directory-submissions/[id]`):**
   - Request list now shows **progress bar (`live / total`)**, verified dofollow count, and **View deliverables / Export CSV** action.
   - New **DIY Submission Tracker** tab/section: pick one of your products, pre-load the 17 catalog directories (`lib/resources.ts`), update statuses/live URLs, and click **Verify link** on each row.
2. **Admin Desk (`app/admin/requests/page.tsx` & `app/admin/requests/[id]/page.tsx`):**
   - Linked from `components/admin/AdminShell.tsx`.
   - Lists `service_requests` filtered by status (`requested`, `reviewing`, `in_progress`, `completed`, `cancelled`).
   - Detail page allows updating request status, target count, admin summary, and adding/updating/bulk-pasting `directory_submissions` rows (CSV or line-by-line parser: `Directory Name, Directory URL, Status, Live URL`) + one-click **Verify All Live Links**.

---

## 21. Phased Implementation Plan (Feature 4)

### Phase 1: Schema & Pure Parsers
- **Files:** `lib/db/schema.ts`, `drizzle/0009_directory_fulfillment.sql`, `lib/fulfillment.ts` (status state machine, CSV export using `csvCell`, bulk CSV/line deliverable parser, progress calculator), `tests/fulfillment.test.ts`.

### Phase 2: Verification API & Server Actions
- **Files:** `app/api/deliverables/[id]/verify/route.ts`, `lib/actions/fulfillment.ts` (maker DIY CRUD + admin request/deliverable mutations with strict `requireAdmin` / owner checks).

### Phase 3: Maker & Admin UI
- **Files:** `components/WorkspacePage.tsx` (upgraded `directory-submissions`), `components/workspace/DirectoryTracker.tsx` (DIY + managed checklist, progress bar, verify button, CSV export), `app/admin/requests/page.tsx`, `app/admin/requests/[id]/page.tsx`, `components/admin/AdminShell.tsx`.

### Phase 4: Verification
- `npm run typecheck`, `npm test`, `scripts/verify-fulfillment.ts` (owner isolation, DIY tracker persistence, SSRF-safe verify mock/guard, admin status update), `npm run build`.

---

## 22. Key Risks & How to Tackle Them (Feature 4)

| Risk | Mitigation |
| --- | --- |
| **External directories blocking automated fetchers (403/Cloudflare)** | Handle non-200 HTTP gracefully (`verified_at` updates with clear message: *"Directory blocked automated check (HTTP 403); confirm manually"*) without overwriting a valid `live_url` or marking it rejected. |
| **Misleading DR claims** | Keep `reference_dr` explicitly labelled `"Reference DR snapshot (Oct 21, 2026)"` consistent with `BUILD_STATUS.md` and `lib/resources.ts`. |
| **Unapproved payment claims** | Maintain existing `DASHBOARD_AUDIT.md` policy: requests continue to state *"Scope, availability, and pricing confirmed before any payment"* until Stripe/checkout is connected. |
| **Authorization leaks between makers** | Enforce `user_id = user.id` on all DIY/request queries and `/api/deliverables/[id]/verify`; admins use `requireAdmin()`. |

---

# Part V — Feature 5: Maker Webhooks, Real-Time Alerts & Weekly ROI Digest

> **Goal:** Deliver high-signal launch events and weekly ROI summaries straight to where product developers actually live—Slack, Discord, custom webhooks, and email—turning Launchboard from a site makers forget after launch day into an ongoing growth feed.

---

## 23. Deep Codebase Investigation & Current Gaps (Feature 5)

### What already exists
- **Transactional email queue (`lib/db/schema.ts:225-240`, `lib/email-outbox.ts`, `lib/email-transport.ts`):**
  - `email_outbox` already implements production-grade Postgres `FOR UPDATE SKIP LOCKED` leasing, Resend REST delivery (`sendQueuedEmail`), retry backoff (`retryDelay`), 24h `Idempotency-Key`, and plain-text safety.
  - Triggered by `app/api/internal/review-emails/route.ts` (bearer `REVIEW_EMAIL_JOB_SECRET`) and `after(safelyDispatchReviewEmails)` in `components/admin/AdminOverview.tsx`.
- **Maker preferences UI (`components/WorkspaceForms.tsx:12-15`, `lib/actions/workspace.ts:27-34`):**
  - `maker_profiles.preferences` already stores 6 boolean switches: `upvotes`, `rankings`, `digest`, `updates`, `newsletter`, `streaks`—but `WorkspaceForms.tsx` currently notes *"Email delivery will be enabled when the publication launches."*
- **In-app notifications (`notifications` table, `lib/discussion-write.ts`, `lib/db/submission-alerts.ts`):**
  - Discussions (`publishDiscussion`) and moderation decisions create `notifications` rows.
  - **Gap found in `lib/actions/reviews.ts`:** `submitReview` calls `upsertReview` and redirects **without creating any `notifications` row, `email_outbox` row, or webhook event for the maker!**

### Critical gaps found
1. **Preferences are collected, not enforced:** Saving `rankings: false` or `digest: true` in `/dashboard/settings` changes nothing because no background digest or notification router reads `maker_profiles.preferences`.
2. **Missing review alerts:** New product reviews (`lib/actions/reviews.ts`) silently write to `reviews` without notifying the product owner.
3. **No developer-native webhooks (Slack / Discord / JSON):** Modern indie hackers and SaaS teams check Slack/Discord or internal ops channels far more often than email. Launchboard has zero webhook destinations or signed event payloads.
4. **No personalized weekly maker ROI digest:** `lib/newsletter.ts` (`getCuratedDigest`) builds a *public* newsletter of top products, not a *private per-maker* digest summarizing views, clicks, AI/MCP reads, rank movement, and directory backlinks.

---

## 24. How to Beat 2027 Competitors (Feature 5)

1. **Native Slack, Discord & HMAC-Signed Custom Webhooks:**
   - One URL paste in `/dashboard/settings`: automatically formats rich Block Kit / Discord Embeds when the URL matches `hooks.slack.com` or `discord.com/api/webhooks`, OR sends a clean JSON payload signed with `X-Launchboard-Signature: t=...,v1=<hmac-sha256>` for custom developer endpoints!
2. **Event-Driven Signal Routing (Never Spammy):**
   - Subscribe independently to high-signal events:
     - `review.created` (new rating + review text)
     - `comment.created` (new discussion question/reply on your product)
     - `ai.spike` (when daily AI/MCP retrievals exceed threshold, e.g. `>= 5` live AI fetches in a day — ties to Feature 1)
     - `launch.rank_finalized` (Top 10 / #1 finalized rank + launch kit link — ties to Feature 3)
     - `deliverable.live` (directory submission verified live — ties to Feature 4)
     - `digest.weekly` (Monday morning UTC ROI summary)
3. **Personalized Monday UTC "Maker ROI Digest":**
   - Combines Features 1–4 into one crisp plain-text email + optional Slack/Discord card:
     - **Human Traffic (7d):** Views, Outbound Clicks, Top-Converting Surface
     - **AI Discovery (7d):** Live AI Retrievals, MCP Lookups, Top Agent Query, Readiness Score
     - **Community & Proof:** New Reviews/Comments, Weekly Rank Status
     - **Distribution:** Newly Verified Directory Links
   - Respects `maker_profiles.preferences.digest` and includes a 1-click preference/unsubscribe link.
4. **Developer-Grade Webhook Reliability & Delivery Log:**
   - Reuse the exact `FOR UPDATE SKIP LOCKED` outbox lease pattern from `lib/email-outbox.ts` in a sibling `webhook_outbox` table, enforce `publicHost()` SSRF protection (`lib/safe-fetch.ts`) on every webhook target URL, and show the last 20 delivery attempts (status code, latency, retry state) + **"Send Test Event"** in `/dashboard/settings`.

---

## 25. Architecture & Technical Design (Feature 5)

### 25.1. Database Schema (`lib/db/schema.ts` + `drizzle/0010_maker_webhooks_digest.sql`)

```sql
-- 1. Maker webhook endpoints (1-3 per maker)
CREATE TABLE "maker_webhooks" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL,
  "label" text NOT NULL DEFAULT 'Primary webhook',
  "url" text NOT NULL,                         -- validated public HTTPS URL
  "kind" text NOT NULL DEFAULT 'json',         -- 'json' | 'slack' | 'discord'
  "secret" text NOT NULL,                      -- per-endpoint HMAC-SHA256 signing secret
  "events" jsonb NOT NULL DEFAULT '[]'::jsonb, -- string[] of subscribed event keys
  "enabled" boolean NOT NULL DEFAULT true,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
CREATE INDEX "maker_webhooks_user_idx" ON "maker_webhooks" ("user_id");

-- 2. Durable webhook delivery outbox (mirrors email_outbox lease/retry pattern)
CREATE TABLE "webhook_outbox" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "webhook_id" uuid NOT NULL REFERENCES "maker_webhooks"("id") ON DELETE CASCADE,
  "event_type" text NOT NULL,
  "payload" jsonb NOT NULL,
  "status" text NOT NULL DEFAULT 'pending',    -- 'pending' | 'sent' | 'failed'
  "attempts" integer NOT NULL DEFAULT 0,
  "next_attempt_at" timestamp with time zone NOT NULL DEFAULT now(),
  "lease_id" uuid,
  "response_status" integer,
  "last_error" text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "sent_at" timestamp with time zone
);
CREATE INDEX "webhook_outbox_due_idx" ON "webhook_outbox" ("status", "next_attempt_at");

-- 3. Idempotency log so weekly maker digests never double-send for the same ISO week
CREATE TABLE "maker_digest_log" (
  "user_id" uuid NOT NULL,
  "week_key" text NOT NULL,                    -- e.g. '2026-W49'
  "sent_at" timestamp with time zone NOT NULL DEFAULT now(),
  PRIMARY KEY ("user_id", "week_key")
);
```

### 25.2. SSRF-Safe Webhook Dispatch & Signing (`lib/webhooks.ts` & `lib/webhook-outbox.ts`)
- **Validation on save (`saveWebhook`):**
  - Require `https://` URL, max 500 chars, no embedded credentials, and run `publicHost(url.hostname)` (`lib/safe-fetch.ts`) to reject `localhost`, private IPs (`10.0.0.0/8`, `127.0.0.1`, `169.254.169.254`, etc.), and reserved domains.
  - Auto-detect `kind`: `hooks.slack.com` -> `'slack'`, `discord.com/api/webhooks` / `discordapp.com/api/webhooks` -> `'discord'`, else `'json'`.
- **Execution (`dispatchWebhooks`):**
  - Claim rows using `FOR UPDATE SKIP LOCKED` + `lease_id` (mirroring `lib/email-outbox.ts`).
  - Re-verify `publicHost(url.hostname)` immediately before sending (prevents DNS rebinding SSRF!).
  - Format payload by `kind`:
    - `json`: `{ id, event, createdAt, data }` + header `X-Launchboard-Signature: t=<unix>,v1=<hmac_sha256>`.
    - `slack` / `discord`: concise formatted blocks/embeds with deep link to `/dashboard/...` or `/products/[slug]`.
  - Timeout `5000ms`, no redirects (`redirect: 'manual'`), exponential backoff up to 5 attempts.
- **Trigger points:**
  - `lib/actions/reviews.ts` (`submitReview`) -> insert `notifications` row + enqueue `review.created` (email if `preferences.updates !== false` + webhook) inside `after()`.
  - `lib/actions/discussion.ts` / `lib/actions/workspace.ts` (`publishDiscussion` / `addComment`) -> enqueue `comment.created` webhook/email (respecting `preferences.updates`).
  - `lib/launch-snapshots.ts` (Feature 3) -> enqueue `launch.rank_finalized`.
  - `app/api/deliverables/[id]/verify/route.ts` / admin fulfillment (Feature 4) -> enqueue `deliverable.live`.
  - `lib/agent-telemetry-db.ts` (Feature 1) -> optional `ai.spike` when a product crosses daily retrieval threshold (at most once per product per UTC day).

### 25.3. Weekly Maker ROI Digest Worker (`app/api/internal/maker-digest/route.ts` & `lib/maker-digest.ts`)
- Secured by bearer `REVIEW_EMAIL_JOB_SECRET` (or `MAKER_DIGEST_JOB_SECRET`), safe to retry because `maker_digest_log (user_id, week_key)` guarantees at-most-once enqueueing per maker per ISO week.
- Queries makers with `>= 1` approved product where `coalesce((preferences->>'digest')::boolean, true) = true`.
- Aggregates last 7 days from:
  - `product_events` + `product_surface_daily` (Feature 2)
  - `product_agent_daily` + `product_agent_queries` + `product_readiness_audits` (Feature 1)
  - `launches` / `reviews` / `comments` (Feature 3)
  - `directory_submissions` (Feature 4)
- Enqueues plain-text summary into `email_outbox` (dispatched by existing `dispatchReviewEmails` / Resend worker) AND `webhook_outbox` (`digest.weekly`).

---

## 26. Phased Implementation Plan (Feature 5)

### Phase 1: Schema, Pure Formatters & Review Notification Fix
- **Files:**
  - `lib/db/schema.ts` + `drizzle/0010_maker_webhooks_digest.sql`
  - `lib/webhooks.ts` — Pure HMAC signer (`signWebhookPayload`), Slack/Discord/JSON payload builders, URL/kind classifier.
  - `lib/maker-digest.ts` — Plain-text & Slack/Discord ROI digest formatter.
  - Fix `lib/actions/reviews.ts` (`submitReview`) to insert maker `notifications` row (skipping self-reviews) + respect `preferences`.
  - `tests/webhooks.test.ts` & `tests/maker-digest.test.ts`.

### Phase 2: Durable Outbox, SSRF-Safe Dispatcher & Cron Endpoints
- **Files:**
  - `lib/webhook-outbox.ts` — `enqueueMakerEvent`, `dispatchWebhooks`, `sendTestWebhook`.
  - `app/api/internal/webhooks/route.ts` — Internal cron worker (plus `after()` opportunistic dispatch on user events).
  - `app/api/internal/maker-digest/route.ts` — Weekly ISO-week digest trigger.
  - Wire `enqueueMakerEvent` into review, comment, rank snapshot, and deliverable-live actions.

### Phase 3: Maker Settings UI (`/dashboard/settings`)
- **Files:**
  - `components/WorkspacePage.tsx` & `components/WorkspaceForms.tsx` — Update `/dashboard/settings` preferences copy based on `emailConfigured()`, add **Developer Webhooks** manager (create/toggle/delete endpoint, reveal/rotate signing secret once, choose events, click **Send Test Ping**, view last 20 delivery statuses), and **Preview Weekly ROI Digest**.

### Phase 4: Verification
- `npm run typecheck`, `npm test`, `scripts/verify-alerts-webhooks.ts` (SSRF private IP rejection, HMAC signature verification, `maker_digest_log` idempotency, `submitReview` notification creation), `npm run build`.

---

## 27. Key Risks & How to Tackle Them (Feature 5)

| Risk | Mitigation |
| --- | --- |
| **SSRF via user-supplied webhook URLs** | Validate with `publicHost()` both on creation and immediately before `fetch` (preventing DNS rebinding), restrict to `https://` standard port, disable redirects, and cap response reads/timeouts. |
| **Leaking webhook signing secrets in UI/logs** | Return raw signing secret only once on creation/rotation; store hashed or masked suffix (`whsec_...abcd`) in read queries and never log secrets or full webhook URLs on error. |
| **Duplicate digests or webhook storms** | Guard weekly digests with primary key `maker_digest_log (user_id, week_key)`, use `FOR UPDATE SKIP LOCKED` leases in `webhook_outbox`, and debounce `ai.spike` alerts to once per product per UTC day. |
| **Email delivery disabled in local/preview environments** | Keep `emailConfigured()` checks explicit (`lib/email-outbox.ts:5`): in-app `notifications` and Slack/Discord/JSON webhooks work immediately even before Resend (`RESEND_API_KEY`) is configured. |

---

## 28. Full 2027 End-to-End Architecture Summary (Features 1–5)

| Feature | Primary Output for Product Developer / Submitter | Key Tables / Modules |
| --- | --- | --- |
| **1. AI Visibility & Readiness** | Live AI retriever vs. crawler telemetry, MCP query radar, 0–100 AEO score, "See What AI Sees" preview, own-site `llms.txt`/JSON-LD fix kit | `product_agent_daily`, `product_agent_queries`, `product_readiness_audits`, `lib/readiness-score.ts` |
| **2. Attributed Traffic & Surfaces** | Surface-by-surface views/clicks/CTR, comparison head-to-head click share, badge referral ROI, SEO-safe human UTMs for GA4/Plausible | `product_surface_daily`, `product_compare_daily`, `lib/attribution.ts`, `ProductTracker.tsx` |
| **3. Dynamic Rank Proof & Launch Kit** | Immutable weekly rank snapshots, multi-variant/theme SVG badges, downloadable milestone PNGs, pre-filled X/LinkedIn/press kit `.md` | `launches.final_rank`, `lib/launch-snapshots.ts`, `lib/launch-badges.ts`, `lib/launch-kit.ts` |
| **4. Directory Fulfillment Tracker** | Managed + DIY directory checklist, automated HTTP 200 & dofollow link verifier, live progress bar, exportable proof CSV | `directory_submissions`, `app/api/deliverables/[id]/verify/route.ts`, `app/admin/requests/*` |
| **5. Webhooks & Weekly ROI Digest** | Slack/Discord/HMAC webhooks, instant review/comment/AI-spike/rank alerts, Monday UTC personalized ROI digest | `maker_webhooks`, `webhook_outbox`, `maker_digest_log`, `lib/webhook-outbox.ts`, `lib/maker-digest.ts` |
