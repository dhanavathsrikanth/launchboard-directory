# Dynamic Rank Proof, Badge Studio & Launch Kit (Feature 3): Value Guide & How to Verify It Working

This guide explains **how Feature 3 helps both product developers/submitters and end-users**, and gives a **step-by-step walkthrough** to test and verify it locally.

For the full architecture, see Part III of [ai-visibility-and-readiness-plan.md](./ai-visibility-and-readiness-plan.md). See also the guides for [Feature 1](./ai-visibility-user-developer-guide.md) and [Feature 2](./surface-attribution-user-developer-guide.md).

---

## 1. How Feature 3 Helps Both Sides

### A. For the Product Developer / Submitter (Maker Side)

Before Feature 3, `/api/badge/[slug]` rendered one static `220×56` dark SVG (`"LISTED ON Launchboard"`), `/api/product-card/[slug]` lacked logos, ranks, or milestone variants, past weekly ranks could drift if votes arrived weeks later, and `/dashboard/products/[id]/status` offered zero launch-day announcement copy. Feature 3 gives makers four concrete deliverables:

1. **Immutable Launch-Week Rank Snapshots (`lib/launch-snapshots.ts`, `launches.final_rank`)**
   - Once an ISO launch week closes (`Monday 00:00 UTC` of the following week via `isWeekClosed`), `ensureWeekFinalized` locks `final_rank`, `final_upvotes`, and `finalized_at` on `launches` and notifies Top-5 makers automatically.
   - Late votes never alter a closed week's `#1 / #2 / #3` official standing—making rank badges and certificates permanently reliable.
2. **Server-Verified Badge Studio (`app/api/badge/[slug]/route.ts`, `components/ListingBadge.tsx`)**
   - Makers can choose from four server-verified badge variants (`listed`, `rank`, `rating`, `ai-ready`) across three themes (`dark`, `light`, `gold`), copy either **HTML** (for websites/footers) or **Markdown** (for GitHub READMEs), and test their return link.
   - Eligibility is enforced server-side: `rating` requires `>= 1` visible review and `ai-ready` requires a Feature 1 Readiness Score `>= 85`, preventing forged claims.
3. **Downloadable Milestone & Logo-Rich OG Cards (`app/api/product-card/[slug]/route.tsx`)**
   - Safely embeds the product's logo (`safeFetch` with automatic monogram fallback on slow/unreachable logos) alongside rank (`#N · Week`), upvotes, review rating, and `AI-Ready` badge.
   - Offers `?variant=milestone` (dark) and `?variant=og` (light) in both `1200×630` (`wide`) and `1080×1080` (`square`) PNG formats with 1-click download (`?download=1`).
4. **Pre-Filled Launch & Press Kit (`lib/launch-kit.ts`, `components/workspace/LaunchKit.tsx`)**
   - Inside `/dashboard/products/[id]/status`, makers get strictly factual, ready-to-copy announcements built from their listing data:
     - **4-post X / Twitter Thread** (`<=280` chars per post) & **Single Launch Post**
     - **LinkedIn Launch Post**
     - **Community Markdown Blurb** (Indie Hackers / Discord / Slack / changelogs)
     - **Downloadable `.md` Press Kit** combining `productMarkdown(facts)`, launch record, and AI readiness score.

---

### B. For the End-User / Visitor (User Side)

1. **Verifiable Social Proof Instead of Unchecked Claims**
   - Visitors clicking a `#1 LAUNCH · WEEK 48` or `RATED 4.9 / 5` badge on a maker's site land on `/products/[slug]#launch-record`, where `Final Rank #N` vs. `Live Rank #N`, upvote counts, and reviews are backed by Launchboard's database.
2. **Safer, Cleaner Embedded Badges**
   - All dynamic SVGs escape interpolated text (`escapeMarkup`) and are served with `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; sandbox`.

---

## 2. How to See It Working (Step-by-Step Walkthrough)

### Step 1: Start the Local Server
From `scrolllaunch-clone` (using Windows low-memory settings per `BUILD_STATUS.md`):

```powershell
$env:LAUNCHBOARD_DIST_DIR='.next-launchboard-dev'
$env:NODE_OPTIONS='--max-old-space-size=1024 --max-semi-space-size=4'
npm run dev -- --webpack --port 3003
```

---

### Step 2: Test the Dynamic SVG Badge Studio (CLI & Browser)
Replace `<slug>` with any approved product slug:

```powershell
# Listed (default) vs Rank (gold) vs Rating (light)
Invoke-WebRequest -Uri "http://localhost:3003/api/badge/<slug>?variant=rank&theme=gold" | Select-Object StatusCode, @{n='Type';e={$_.Headers['Content-Type']}}
Invoke-WebRequest -Uri "http://localhost:3003/api/badge/<slug>?variant=listed&theme=light" | Select-Object StatusCode
```

In the browser, open `/dashboard/products/<id>/edit` (for an approved product) or `/products/<slug>` → **Listing badge & website tools** to toggle **Variant** (`Listed`, `Weekly rank`, `Rating`, `AI-Ready`) and **Theme** (`Dark`, `Light`, `Gold`) and copy HTML or Markdown embed code.

---

### Step 3: Test Milestone PNG Cards & Download
Open in a browser or inspect headers via PowerShell:

```powershell
# Wide milestone PNG (1200x630)
Invoke-WebRequest -Uri "http://localhost:3003/api/product-card/<slug>?variant=milestone&format=wide" | Select-Object StatusCode, @{n='Type';e={$_.Headers['Content-Type']}}

# Square milestone PNG download (1080x1080)
Invoke-WebRequest -Uri "http://localhost:3003/api/product-card/<slug>?variant=milestone&format=square&download=1" | Select-Object StatusCode, @{n='Disposition';e={$_.Headers['Content-Disposition']}}
```

---

### Step 4: Inspect the Launch Kit & Finalized Rank in the Dashboard (UI)
1. Sign in as the maker and open `/dashboard/products/<id>/status`.
2. Scroll to **Launch proof & distribution kit**:
   - Toggle `Milestone dark` / `Light card` and `1200×630` / `1080×1080`, then click **Download PNG**.
   - Switch between **X Thread**, **Single Post**, **LinkedIn**, **Community Blurb**, and **Press Kit (.md)** and click **Copy** or **Download .md**.
3. Open a closed launch week page (`/week/<year>/<closed-week>`) or `/products/<slug>` to see `Final Rank #N` locked in via `ensureWeekFinalized`.

---

### Step 5: Automated Verification Checks
1. **Unit tests (111 passing tests including `tests/launch-badges.test.ts` and `tests/launch-kit.test.ts`):**
   ```powershell
   npm test
   ```
2. **Database & live endpoint verification:**
   ```powershell
   $env:AI_CHECK_URL='http://localhost:3003'
   npx tsx scripts/verify-launch-proof.ts
   ```
