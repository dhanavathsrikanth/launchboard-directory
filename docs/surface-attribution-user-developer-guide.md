# Attributed Traffic & Surface Breakdown (Feature 2): Value Guide & How to Verify It Working

This guide explains **how Feature 2 helps both product developers/submitters and end-users**, and gives a **step-by-step walkthrough** to test and verify it locally.

For the full architecture and schema design, see Part II of [ai-visibility-and-readiness-plan.md](./ai-visibility-and-readiness-plan.md). For Feature 1's guide, see [ai-visibility-user-developer-guide.md](./ai-visibility-user-developer-guide.md).

---

## 1. How Feature 2 Helps Both Sides

### A. For the Product Developer / Submitter (Maker Side)

Before Feature 2, outbound `Visit website` links used `rel="noopener noreferrer"` (`LISTING_LINK_REL` in `lib/seo.ts`), which stripped the HTTP `Referer` header without appending UTM tags—making Launchboard traffic appear as unattributed `"Direct"` visits in the maker's own analytics. Meanwhile, comparison pages had a string-concatenation UTM bug (`ProductComparison.tsx`), and `/dashboard/analytics` gave zero breakdown of *which* page drove clicks. Feature 2 solves this with five concrete outputs:

1. **Clean Referral Attribution Inside GA4, Plausible & PostHog (`lib/attribution.ts`, `components/ProductTracker.tsx`)**
   - Every human click (left-click, middle-click, or keyboard `Enter`) on an outbound product link enriches the destination URL using `new URL()` with:
     - `utm_source` (defaults to `launchboard`, customizable per product)
     - `utm_medium` (exact Launchboard surface: e.g. `weekly_board`, `product_hero`, `category_hub`, `compare_page`, `alternatives_hub`, `catalog_search`, `taxonomy_hub`, `related_rail`)
     - `utm_campaign` (product slug, `<a-vs-b>` matchup, or custom maker override)
     - `utm_content` (surface context such as category slug or ISO week key)
   - Existing query parameters (`?ref=home`), `#hash` anchors, and maker-supplied `utm_source` parameters are preserved safely.
2. **SEO-Safe Canonical Backlinks (`app/products/[slug]/page.tsx`, `components/ProductRow.tsx`, `components/HomeLeaderboard.tsx`)**
   - Server-rendered HTML anchors keep the clean canonical `href={product.website}` (zero parameterized URL dilution for search engines and AI crawlers), while human interactions apply UTMs at click time (`pointerdown` / `keydown` / `click` / `auxclick`).
3. **Conversion by Discovery Surface (`components/workspace/SurfaceAnalyticsPanel.tsx`)**
   - On `/dashboard/analytics`, **Traffic by surface & attribution** breaks down **Views**, **Website clicks**, **Click share (%)**, and **CTR** across every Launchboard surface so makers know whether buyers convert better from `/compare/*`, `/categories/*`, `/alternatives/*`, or the weekly leaderboard.
4. **Head-to-Head Comparison Intelligence (`product_compare_daily`)**
   - Shows which `/compare/<product>-vs-<rival>` pages visitors opened, how many views each matchup received, how many outbound clicks your product won, and your head-to-head **Click share (%)**—plus one-click links to share winning comparison pages.
5. **Inbound Badge ROI & Custom UTM Controls (`components/ProductForm.tsx`)**
   - Counts **Badge referrals** when visitors arrive at `/products/[slug]` from the maker's own domain (`document.referrer` hostname match) or `?via=badge`.
   - Makers can toggle **Smart UTM attribution** on/off or customize `utm_source` and `utm_campaign` in **Outbound UTM attribution** inside `/dashboard/products/new` or `/dashboard/products/[id]/edit`, and preview live links in `/dashboard/analytics`.

---

### B. For the End-User / Visitor (User Side)

1. **Zero Redirect Delay or Broken URLs**
   - Outbound links go directly to the product's website (no slow `/out?url=...` redirect bounce), and `buildAttributedUrl` uses `new URL()`—fixing the old comparison-page bug that broke websites already containing `?query=1` parameters.
2. **Accurate, Canonical Destination Links**
   - Copy-link, screen-reader, and crawler inspection of `href` always points cleanly to the official domain, while respecting `badgeFollowed` link policy across comparison and product pages.

---

## 2. How to See It Working (Step-by-Step Walkthrough)

### Step 1: Start the Local Server
From `scrolllaunch-clone` (using Windows low-memory settings per `BUILD_STATUS.md`):

```powershell
$env:LAUNCHBOARD_DIST_DIR='.next-launchboard-dev'
$env:NODE_OPTIONS='--max-old-space-size=1024 --max-semi-space-size=4'
npm run dev -- --webpack --port 3003
```

> Confirm `0007_surface_attribution.sql` has been applied (already migrated on the configured Neon database).

---

### Step 2: Verify Clean Canonical SSR HTML vs. Click-Time UTMs
1. Inspect the raw SSR HTML of an approved product page (replace `<slug>` with any approved product):
   ```powershell
   (Invoke-WebRequest -Uri "http://localhost:3003/products/<slug>").Content | Select-String -Pattern "data-surface|data-utm-url"
   ```
   - You will see `href="<website>"` (clean canonical URL), `data-surface="product_hero"`, and `data-utm-url="...utm_source=launchboard&utm_medium=product_hero..."`.
2. Open `http://localhost:3003/products/<slug>` in your browser, open **DevTools → Network**, and click **Visit website**:
   - The opened tab lands on `<website>?utm_source=launchboard&utm_medium=product_hero&...`.
   - In Network, `POST /api/events` sends `{ slug, kind: "click", surface: "product_hero", context: "<launchWeek>" }` and returns `200 { ok: true }`.

---

### Step 3: Trigger Multi-Surface & Comparison Attribution
1. **Weekly board click:** On `http://localhost:3003/`, click a product's website title link (`surface: "weekly_board"`).
2. **Category click:** Open `http://localhost:3003/categories/<category-slug>` and click a product's website link (`surface: "category_hub"`).
3. **Comparison view + click:** Open `http://localhost:3003/compare/<slug-a>-vs-<slug-b>` (`CompareViewTracker` logs a comparison view to `product_compare_daily`), then click **Visit Website** on Product A (`surface: "compare_page"`, `rivalSlug: "<slug-b>"`).
4. **Badge referral simulation:** Visit `http://localhost:3003/products/<slug>?via=badge` (`ProductTracker` sends `kind: "badge_referral"`).

*(Note: `app/api/events/route.ts` enforces a 5-minute in-memory burst dedup per `(visitor, slug, kind, surface, context)` so repeated double-clicks don't inflate surface hits.)*

---

### Step 4: View the Breakdown in Maker Analytics (UI)
1. Sign in as the maker of the tested product and open:
   `http://localhost:3003/dashboard/analytics`
2. Scroll to **Traffic by surface & attribution**:
   - **Stat cards:** `Attributed clicks`, `Badge referrals`, `Compare views`, `Top surface`.
   - **Conversion by discovery surface table:** Shows `Views`, `Website clicks`, `Click share`, and `CTR` per surface (`Weekly leaderboard`, `Product page CTA`, `Category directory`, `Head-to-head compare`, etc.).
   - **Head-to-head comparisons table:** Shows `<Product A> vs <Product B>`, `Views`, `Your clicks`, and `Click share` %.
   - **Outbound UTM attribution preview:** Shows the exact URLs generated for `Board` and `Hero`.

---

### Step 5: Customize or Disable UTMs Per Product
1. Open `/dashboard/products/<id>/edit`.
2. Expand **Outbound UTM attribution** near the bottom of the form.
3. Uncheck **Enable Smart UTM attribution on human clicks** (or set custom `utm_source` / `utm_campaign`) and save.
4. Reload `/dashboard/analytics` to confirm **Outbound UTM attribution preview** reflects your updated setting.

---

### Step 6: Automated Verification Checks
1. **Unit tests (107 passing tests including `tests/attribution.test.ts`):**
   ```powershell
   npm test
   ```
2. **Database & SSR/API verification script:**
   ```powershell
   $env:AI_CHECK_URL='http://localhost:3003'
   npx tsx scripts/verify-attribution.ts
   ```
   This confirms:
   - `product_surface_daily` and `product_compare_daily` are reachable in Postgres.
   - `POST /api/events` rejects invalid `surface` values with HTTP `400`.
   - Public SSR product pages render `data-product-slug` and `data-surface="product_hero"` cleanly.
