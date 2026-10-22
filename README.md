# Launchboard

The directory now includes the public discovery hubs, maker workspace, resource pages, and 73 utility routes reconstructed from the observed ScrollLaunch page families. See [BUILD_STATUS.md](BUILD_STATUS.md) for route coverage, verification commands, and external integrations that still need configuration.

A product launch directory for indie makers: ship a product, collect upvotes,
and get an indexable page that Google and AI assistants can cite.

Everything is backed by a real Postgres database (Neon) with Neon Auth for
accounts — there is no mock data path and no static demo state.

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, Tailwind CSS v4 |
| Database | Neon Postgres (`neondb`) |
| ORM | Drizzle ORM + `drizzle-kit` migrations, `@neondatabase/serverless` HTTP driver |
| Auth | Neon Auth (managed Better Auth) via `@neondatabase/auth` |
| Validation | Zod |

---

## Getting started

```bash
npm install
cp .env.example .env.local     # then fill in the values below
npm run db:migrate             # create tables, enums, indexes, FKs
npm run db:seed                # 16 categories, 31 demo products, week 2026-W43
npm run dev                    # http://localhost:3000
```

Production build:

```bash
npm run build && npm start
```

### Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | yes | Pooled connection string from the Neon console (Connect → Connection pooling). |
| `NEON_AUTH_BASE_URL` | yes | Auth base URL for the branch, ending in `/neondb/auth`. |
| `NEON_AUTH_COOKIE_SECRET` | yes | 32+ char secret used to sign the session cookie. |
| `NEXT_PUBLIC_SITE_URL` | yes | Public origin used for canonical URLs, Open Graph, JSON-LD and API links. |
| `ADMIN_EMAILS` | no | Comma-separated emails allowed into `/admin`. |

Generate a cookie secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
```

`drizzle.config.ts` reads `.env.local` directly, so the CLI scripts work without
exporting anything into the shell.

### Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload. |
| `npm run build` / `npm start` | Production build and serve. |
| `npm run db:generate` | Generate a new SQL migration from `lib/db/schema.ts`. |
| `npm run db:migrate` | Apply pending migrations. |
| `npm run db:seed` | Insert the starter catalog (idempotent: upserts by slug). |
| `npm run db:studio` | Open Drizzle Studio against the configured database. |

### Becoming an admin

1. Create an account at `/auth/sign-up`.
2. Put that email in `ADMIN_EMAILS` in `.env.local`
   (e.g. `ADMIN_EMAILS=you@example.com`). Next picks up `.env.local` changes
   without a restart in development; a deployed app needs the variable set in
   your host's environment and a redeploy.
3. Reload — `/admin` now shows the moderation queue.

Alternatively, set `role = 'admin'` on the row in `neon_auth.user`; the check
accepts either signal.

---

## How it works

### Pages

| Route | Purpose |
| --- | --- |
| `/` | Current ISO week's board, ranked by upvotes. |
| `/week/[year]/[week]` | Archive of any past (or future) week. |
| `/products` | All approved launches, searchable and filterable by category. |
| `/products/[slug]` | Product page: stats, categories, reviews, related launches, JSON-LD. |
| `/products/[slug]/reviews` | Review list and the create/update/delete form. |
| `/categories`, `/categories/[slug]` | Category index and per-category shelves. |
| `/dashboard` | Your launches, live counts, moderation entry point for admins. |
| `/dashboard/products/new` | Submit a launch (creates a `pending` product). |
| `/dashboard/products/[id]` | Edit or delete one of your own launches. |
| `/admin` | Moderation queue: approve or reject pending submissions. |
| `/auth/sign-in`, `/auth/sign-up` | Neon Auth account screens. |
| `/about`, `/pricing`, `/terms`, `/privacy` | Static content pages. |

### Machine-readable surfaces

| Endpoint | Format |
| --- | --- |
| `/llms.txt` | Site map for LLM crawlers, following llmstxt.org. |
| `/openapi.json` | OpenAPI 3.1 contract for the public API. |
| `/api/v1/products` | JSON feed; supports `?q=`, `?category=`, `?limit=` (1–200). |
| `/api/md/[slug]` | Markdown twin of any product page. |

All four are DB-backed and return `200` against a migrated, seeded database.

### Data model

`products` is the single source of truth for a listing. A row starts life as
`pending` when its maker submits it, and becomes `approved` (with a `launches`
row for the current ISO week) when an admin moderates it. Rejected products stay
in the table but are excluded from every public surface.

- **`products`** — name, slug, tagline, description, website, logo, pricing type,
  maker (`maker_id` → `neon_auth.user`, `SET NULL` on account deletion), status.
- **`categories`** / **`product_categories`** — many-to-many, slug-based URLs.
- **`launches`** — one row per product per `(year, week)`, plus `premium` and
  `seed_upvotes`. Seeded products keep their historical snapshot counts here.
- **`votes`** — one row per `(launch_id, user_id)`; the count shown is always
  `seed_upvotes + count(votes)`, so snapshot data and real votes never drift.
- **`reviews`** — one per `(product_id, user_id)`; re-publishing updates the
  existing row instead of stacking duplicates. Rating is constrained to 1–5.

Approval, submission and deletion are compound writes; they run through
`sql.transaction([...])` (the Neon HTTP driver has no interactive transactions).
Voting is a single atomic CTE that deletes-or-inserts, guarded by a unique index,
so double clicks and concurrent tabs cannot produce duplicate votes.

### Layout of the code

```
app/                 routes, route handlers, server actions entry points
components/          AppShell, header/sidebar, board rows, forms, vote button
lib/db/schema.ts     Drizzle schema — the only place tables are defined
lib/db/queries.ts    read models (board, weeks, products, categories, reviews…)
lib/db/writes.ts     atomic writes (vote toggle, review upsert, moderation)
lib/auth/            Neon Auth instance, session helpers, admin gate
lib/actions/         server actions wired to the forms
lib/site.ts          brand name, tagline, nav, pricing labels, slug helpers
lib/weeks.ts         ISO week math shared by boards and archives
lib/seed/            starter catalog snapshot and category metadata
drizzle/             generated SQL migrations (including manual FK hardening)
```

### Notes for deployment

- Pages that read the database are marked `export const dynamic = 'force-dynamic'`;
  the board, product pages, dashboard and admin are never cached at build time.
- `proxy.ts` exchanges OAuth return verifiers for local session cookies. Browsing
  is public; each server action and the dashboard/admin routes check the session.
- Set `NEXT_PUBLIC_SITE_URL` to the real origin before deploying — it is baked
  into canonical URLs, Open Graph tags, JSON-LD and every API response.
- Rename the product in one place: `SITE.name` in `lib/site.ts`. Nav labels,
  metadata, footer and feed titles all read from it.
