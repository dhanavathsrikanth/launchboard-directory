# AI Visibility Telemetry & Listing Readiness: Value Guide & How to Verify It Working

This guide explains **who benefits from Feature 1** (end-users/buyers, product developers/submitters, and directory reviewers) and gives a **step-by-step walkthrough** to run and observe every part of it locally.

For full implementation details, see [ai-visibility-and-readiness-plan.md](./ai-visibility-and-readiness-plan.md).

---

## 1. How This Feature Helps Both Sides

### A. For the Product Developer / Submitter (Maker Side)

Before Feature 1, makers only saw daily browser `views`, `clicks`, `upvotes`, and `reviews`—with zero feedback on listing completeness or whether AI tools/APIs were reading their product. Now they get five concrete outputs:

1. **Live Guidance Before Submitting (`components/ProductForm.tsx`)**
   - While creating or editing a launch on `/dashboard/products/new` or `/dashboard/products/[id]/edit`, the **AI & listing readiness** meter updates in real time (`0–85` on-platform points).
   - Clicking any missing-point chip (e.g., `+7 pts: Clear problem statement`, `+8 pts: Structured use cases`) automatically opens the right collapsed section and focuses that exact input.
2. **Proof of AI & Agent Discovery (`components/workspace/AgentAnalyticsPanel.tsx`)**
   - `/dashboard/analytics` separates **Live AI Retrievals** (human-triggered fetches from `OAI-SearchBot`, `ChatGPT-User`, `Claude-User`, `Perplexity-User`, `Gemini-Deep-Research`), **MCP / REST / Markdown Reads** (`/api/mcp`, `/api/md/[slug]`, `/api/v1/products`, `/v1/*`), and **Index Crawlers** (`GPTBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`, `CCBot`).
   - Makers see which AI family and machine channel are reading their product, even weeks after launch week ends.
3. **Agent Query Radar (Market & Positioning Intelligence)**
   - Whenever an AI agent or API client calls MCP `search` or `/api/v1/products?q=...` and a maker's product lands in the top 10 results, the sanitized search term/category is logged in `product_agent_queries` and displayed in **Agent query radar**—showing developers *what prompts and problem keywords* actually surface their product.
4. **"See What AI Sees" & Own-Site AEO Bridge (`components/workspace/ReadinessInspector.tsx`)**
   - On `/dashboard/products/[id]/status`, makers get a **0–100 Readiness Score** plus four interactive views:
     - **AI Answer Preview:** Exact extracted answers for cost, audience/use cases, and alternatives—explicitly flagging missing facts (e.g., paid product missing `startingPrice`).
     - **Markdown Twin:** Copyable preview of `/api/md/[slug]`.
     - **MCP Payload:** Exact JSON returned by `POST /api/mcp` (`tools/call: product`).
     - **Own-Site Fix Kit:** Ready-to-copy `/llms.txt`, `SoftwareApplication` JSON-LD `<script>`, and AI-friendly `/robots.txt` rules pre-filled for their website.
   - Clicking **Run website AEO check** (`POST /api/readiness/[slug]`) inspects their own live domain for AI crawler blocks, `/llms.txt`, and `SoftwareApplication` JSON-LD (scoring the remaining 15/100 points).
5. **Category Peer Benchmarking**
   - `/dashboard/analytics` compares the maker's readiness score against anonymized approved category peers (`Category median` and `Top-quartile average`).

---

### B. For the End-User / Buyer & Their AI Assistants (User Side)

End-users and buyers rarely fill out forms—they benefit from **higher-signal listings and reliable answers**:

1. **Fewer Thin or Ambiguous Product Pages**
   - Because makers see immediate point rewards for filling `problem`, `solution`, `unique` differentiator, `useCases`, `audience`, `platforms`, `alternatives`, and `startingPrice`, shoppers get clear answers directly on `/products/[slug]` instead of vague marketing slogans.
2. **Accurate AI Assistant Recommendations & Comparisons**
   - When a user asks ChatGPT, Claude, Perplexity, or an MCP-connected coding/research assistant *"Find an open-source changelog tool"* or *"What does AcmeFlow cost?"*, the assistant retrieves richer, consistent facts from `/api/md/[slug]`, `/api/mcp`, `/api/v1/products`, and `SoftwareApplication` / `FAQPage` JSON-LD—reducing hallucinated pricing or missing platform support.
3. **Cleaner Alternative & Use-Case Discovery**
   - More complete `alternatives`, `platforms`, and `useCases` tags improve `/alternatives/*`, `/platform/*`, `/compare/*`, and catalog search accuracy for human visitors.

---

### C. For Directory Moderators / Admins

- On `/admin/products/[id]`, reviewers see a **Listing readiness (`listingScore/85`)** card listing missing on-platform AEO facts so they can give specific, actionable feedback when choosing `Request changes`.

---

## 2. How to See It Working (Step-by-Step Walkthrough)

### Step 1: Start the Local Server
Per `BUILD_STATUS.md` (Windows low-memory safe setup), run from `scrolllaunch-clone`:

```powershell
$env:LAUNCHBOARD_DIST_DIR='.next-launchboard-dev'
$env:NODE_OPTIONS='--max-old-space-size=1024 --max-semi-space-size=4'
npm run dev -- --webpack --port 3003
```

> Confirm `.env.local` has your `DATABASE_URL` and that `0006_ai_visibility.sql` has been applied (already migrated on the configured Neon database).

---

### Step 2: See the Live Readiness Meter in the Launch Form (UI)
1. Sign in and open `http://localhost:3003/dashboard/products/new` (or edit an existing product at `/dashboard/products/<id>/edit`).
2. Scroll down to **AI & listing readiness** above **Listing preview**.
3. Type a longer description (`400+` chars), expand **More about your product** and add `useCases`, `alternatives`, `problem`, `solution`, or click one of the `+N pts` chips (e.g. `+7 pts: Clear problem statement`) to watch the form jump to that field and update the score live out of `85`.

---

### Step 3: See the Readiness Inspector & "See What AI Sees" (UI)
1. Save a draft or submit a product, then open `/dashboard/products/<id>/status` (also linked from **My products → Launch status**).
2. Inspect the **AI visibility & AEO readiness** card:
   - View the **0–100** score and 5 pillar progress bars (`Core Identity`, `Answer Narrative`, `Structured Taxonomies`, `Commercial & Proof`, `Own-Site AEO Bridge`).
   - Switch between **AI Answer Preview**, **Markdown Twin**, **MCP Payload**, and **Own-Site Fix Kit** tabs.
   - Click **Run website AEO check** to trigger `POST /api/readiness/<slug>` against your product's `website` (requires a public `https://` domain; private/localhost URLs are blocked by SSRF protection in `lib/safe-fetch.ts`).

---

### Step 4: Trigger Real AI, Markdown, MCP & API Telemetry (CLI)
Pick any **approved** product slug from `/products` (e.g. replace `<slug>` below with an approved product slug from your catalog) and run these commands in another PowerShell terminal:

```powershell
# 1. Simulate ChatGPT-User fetching the Markdown twin
Invoke-WebRequest -Uri "http://localhost:3003/api/md/<slug>" -Headers @{ "User-Agent" = "ChatGPT-User/1.0" } | Select-Object StatusCode

# 2. Simulate Perplexity-User calling MCP `product`
Invoke-RestMethod -Method Post -Uri "http://localhost:3003/api/mcp" -ContentType "application/json" -Headers @{ "User-Agent" = "Perplexity-User/1.0" } -Body '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"product","arguments":{"slug":"<slug>"}}}'

# 3. Simulate an AI agent searching via MCP `search` (populates Agent Query Radar)
Invoke-RestMethod -Method Post -Uri "http://localhost:3003/api/mcp" -ContentType "application/json" -Headers @{ "User-Agent" = "Claude-Desktop/1.0" } -Body '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"search","arguments":{"q":"ai","limit":5}}}'

# 4. Simulate ClaudeBot crawling the public HTML product page
Invoke-WebRequest -Uri "http://localhost:3003/products/<slug>" -Headers @{ "User-Agent" = "ClaudeBot/1.0" } | Select-Object StatusCode
```

*(Note: There is a 60-second burst deduplication window per `(client, product, channel, family, intent)` in `lib/agent-telemetry.ts`, so repeated identical hits within 60 seconds collapse cleanly to 1 hit.)*

---

### Step 5: View the Telemetry in the Maker Analytics Dashboard (UI)
1. Sign in as the maker who owns that approved product (or test with a product owned by your account) and open:
   `http://localhost:3003/dashboard/analytics`
2. Scroll to **AI & agent discovery**:
   - **Stat cards:** `AI & agent fetches`, `Live AI retrievals`, `MCP & API reads`, `Avg. AI readiness`.
   - **Daily stacked bar chart:** Shows UTC daily breakdown across Live AI retrievals (teal), MCP/Markdown/API (indigo), and Index crawlers (slate).
   - **By AI family & By machine channel tables:** Shows `OpenAI (ChatGPT / OAI)`, `Perplexity`, `Anthropic (Claude)`, `MCP Clients`, `Markdown Twin (/api/md)`, and `HTML AI Crawler`.
   - **Agent query radar:** Shows the matched query (e.g., `ai`) from the MCP `search` call.
   - **Product performance table & CSV export:** Shows `AI & MCP` hits and clickable `Readiness` score per product, and **Export CSV** includes the new columns.

---

### Step 6: Automated Verification Checks
1. **Unit tests (104 tests covering readiness scoring, telemetry classification, query sanitization, and onsite evaluation):**
   ```powershell
   npm test
   ```
2. **Database & live endpoint verification script (runs against `http://localhost:3003` when the dev server is up):**
   ```powershell
   $env:AI_CHECK_URL='http://localhost:3003'
   npx tsx scripts/verify-ai-visibility.ts
   ```
   This confirms:
   - `product_agent_daily`, `product_agent_queries`, and `product_readiness_audits` are reachable.
   - Unauthenticated `POST /api/readiness/<slug>` is rejected with HTTP `401`.
   - `GET /api/md/<slug>` (`ChatGPT-User/1.0`) and `POST /api/mcp` (`Perplexity-User/1.0`) increment `product_agent_daily` via non-blocking `after()`.
