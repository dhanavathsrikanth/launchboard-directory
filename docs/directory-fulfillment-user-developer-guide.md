# Real Directory Fulfillment & Self-Serve Backlink Tracker (Feature 4): Value Guide & How to Verify It Working

This guide explains **how Feature 4 helps both product developers/submitters and end-users**, and gives a **step-by-step walkthrough** to test and verify it locally.

For the full architecture, see Part IV of [ai-visibility-and-readiness-plan.md](./ai-visibility-and-readiness-plan.md). See also the guides for [Feature 1](./ai-visibility-user-developer-guide.md), [Feature 2](./surface-attribution-user-developer-guide.md), and [Feature 3](./launch-proof-and-kit-user-developer-guide.md).

---

## 1. How Feature 4 Helps Both Sides

### A. For the Product Developer / Submitter (Maker Side)

Before Feature 4, `/dashboard/directory-submissions` only recorded an opaque `{ status: 'requested' }` row in `service_requests`, gave makers zero deliverables or live link proof, and offered no free tracking tools. Feature 4 turns distribution into a transparent, verifiable workspace:

1. **Managed Campaign Deliverables & Progress Bar (`directory_submissions`, `components/workspace/DirectoryTracker.tsx`)**
   - Every placement request now displays live progress (`live / total`), `submitted` count, `verified dofollow` count, and an admin scope/status summary (`admin_summary`).
   - Makers see every target directory, status (`Queued`, `Submitted`, `Live`, `Rejected`, `Needs info`), and clickable live listing URLs.
2. **Automated HTTP 200 & Dofollow Backlink Verifier (`POST /api/deliverables/[id]/verify`)**
   - Reuses Launchboard's SSRF-safe `safeFetch` (`lib/safe-fetch.ts`) and `inspectBacklink` (`lib/backlinks.ts`) to inspect any deliverable's `live_url` against the maker's product website—confirming HTTP 200 reachability, link presence, and whether the backlink is `Dofollow` vs. `Nofollow/Restricted`.
   - Gracefully handles bot-blocked directories (`HTTP 403/429/503`) without deleting live URLs.
3. **Free Self-Serve DIY Directory Tracker (All Makers)**
   - Even without requesting a paid campaign, any maker can pick a product, click **Load 17 curated directories** (seeded from `lib/resources.ts` with reference DR snapshots), add custom directories, save live URLs/statuses, and run the automated link verifier.
4. **Spreadsheet-Safe CSV Proof Export (`lib/fulfillment.ts`)**
   - One-click **Export proof CSV** downloads a complete report (`Directory`, `Directory URL`, `Reference DR`, `Status`, `Live URL`, `Link Found`, `Link Type`, `Verified At`) with spreadsheet formula neutralization (`csvCell`).

---

### B. For Directory Admins & End-Users

1. **Dedicated Admin Fulfillment Desk (`/admin/requests`, `/admin/requests/[id]`)**
   - Admins can review incoming placement requests, set campaign status (`Requested`, `Reviewing scope`, `In progress`, `Completed`, `Cancelled`), bulk-import directory rows (`Name, URL, status, liveUrl`), update individual deliverables, verify links in-place, and automatically notify makers in `/dashboard/notifications`.
2. **Higher-Quality Cross-Ecosystem Listings for Users**
   - Consistent, verified product profiles across partner directories and integrations (`Slack`, `Zapier`, `G2`, `SourceForge`, etc.) help users find accurate, up-to-date software information everywhere they search.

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

### Step 2: Try the Free DIY Submission Tracker (Maker UI)
1. Sign in and open `http://localhost:3003/dashboard/directory-submissions`.
2. Scroll to **DIY submission tracker**.
3. Select one of your products and click **Load 17 curated directories** (populates `Chrome Web Store`, `SourceForge`, `G2`, `Product Hunt`, etc., with dated reference DRs).
4. Add a custom directory or change a row's status to `Live`, paste a public listing URL containing a link to your product's website, click **Save**, and click **Verify link** (`POST /api/deliverables/<id>/verify`).
5. Click **Export proof CSV** to download `launchboard-diy-submissions.csv`.

---

### Step 3: Fulfill a Campaign from the Admin Desk (Admin UI)
1. Submit a test placement request in **Request a distribution plan** on `/dashboard/directory-submissions` (no payment is taken).
2. Sign in as an admin and open `http://localhost:3003/admin/requests`, then open the request detail page.
3. In **Bulk import deliverables**, paste a few lines such as:
   ```text
   SourceForge, https://sourceforge.net, live, https://sourceforge.net
   G2, https://www.g2.com, submitted
   ```
   and click **Import deliverables**.
4. Update **Campaign status** to `In progress` or `Completed` and save.
5. Reopen `/dashboard/directory-submissions` as the maker to see the live progress bar, deliverables table, and maker notification.

---

### Step 4: Automated Verification Checks
1. **Unit tests (114 passing tests including `tests/fulfillment.test.ts`):**
   ```powershell
   npm test
   ```
2. **Database & API auth verification:**
   ```powershell
   $env:AI_CHECK_URL='http://localhost:3003'
   npx tsx scripts/verify-fulfillment.ts
   ```
