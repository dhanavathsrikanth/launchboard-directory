/**
 * Seed the launch board from the historical snapshot in `lib/seed/catalog.ts`.
 *
 *   npm run db:seed
 *
 * Idempotent: products are keyed by slug, categories by slug, launches by
 * (product, year, week). Re-running only fills in what is missing.
 */
import './env';
import { SEED_PRODUCTS } from './seed/catalog';
import { categoryMeta } from './seed/category-meta';
import { slugifyCategory, type PricingType } from './site';
import { sql } from './db/index';

async function main() {
  const existing = await sql`select count(*)::int as n from products`;
  const already = (existing[0] as { n: number }).n;

  if (already > 0 && !process.argv.includes('--force')) {
    console.log(`Products already present (${already}). Use --force to re-run the upsert.`);
    return;
  }

  const names = new Set<string>();
  for (const product of SEED_PRODUCTS) for (const name of product.categories) names.add(name);

  let categoriesTouched = 0;
  for (const name of names) {
    const slug = slugifyCategory(name);
    const blurb = categoryMeta[name]?.blurb ?? 'Fresh launches from the indie community.';
    await sql`
      insert into categories (name, slug, blurb)
      values (${name}, ${slug}, ${blurb})
      on conflict (slug) do update set name = excluded.name, blurb = excluded.blurb
    `;
    categoriesTouched += 1;
  }

  const categoryRows = await sql`select id, name from categories`;
  const categoryIdByName = new Map(
    categoryRows.map((row) => {
      const r = row as { id: string; name: string };
      return [r.name, r.id] as const;
    }),
  );

  let productsTouched = 0;
  for (const product of SEED_PRODUCTS) {
    const [yearPart, weekPart] = product.launchWeek.split('-W');
    const year = Number(yearPart);
    const week = Number(weekPart);

    const inserted = await sql`
      insert into products
        (slug, name, tagline, description, website, logo_url, pricing_type, status, maker_name, created_at)
      values
        (${product.slug}, ${product.name}, ${product.tagline},
         ${`${product.name} is ${product.tagline.replace(/\.$/, '')}.`},
         ${product.website}, ${product.logoUrl}, ${product.pricingType as PricingType}, 'approved',
         'Launchboard', ${new Date(Date.UTC(year, 0, 1 + (week - 1) * 7))})
      on conflict (slug) do update set
        name = excluded.name,
        tagline = excluded.tagline,
        website = excluded.website,
        logo_url = excluded.logo_url,
        pricing_type = excluded.pricing_type,
        status = 'approved'
      returning id
    `;

    const productId = (inserted[0] as { id: string }).id;

    for (const categoryName of product.categories) {
      const categoryId = categoryIdByName.get(categoryName);
      if (!categoryId) continue;
      await sql`
        insert into product_categories (product_id, category_id)
        values (${productId}, ${categoryId})
        on conflict do nothing
      `;
    }

    await sql`
      insert into launches (product_id, year, week, seed_upvotes, premium)
      values (${productId}, ${year}, ${week}, ${product.upvotes}, ${product.premiumListing})
      on conflict (product_id, year, week) do update set
        seed_upvotes = excluded.seed_upvotes,
        premium = excluded.premium
    `;

    productsTouched += 1;
  }

  console.log(
    `Seeded ${categoriesTouched} categories and ${productsTouched} products. Board week(s): ${[
      ...new Set(SEED_PRODUCTS.map((p) => p.launchWeek)),
    ].join(', ')}.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
