import {
  and,
  asc,
  desc,
  eq,
  ilike,
  inArray,
  or,
  sql as raw,
} from 'drizzle-orm';
import { db } from './index';
import { categories, launches, productCategories, products, reviews, votes } from './schema';
import type { PricingType } from '@/lib/site';

/* -------------------------------------------------------------------------- */
/* View models                                                                 */
/* -------------------------------------------------------------------------- */

export type BoardProduct = {
  id: string;
  /** Null only for a product that has never been placed on a weekly board. */
  launchId: string | null;
  slug: string;
  name: string;
  tagline: string;
  logoUrl: string;
  website: string;
  pricingType: PricingType;
  categories: string[];
  categorySlugs: string[];
  upvotes: number;
  reviewCount: number;
  reviewRatingAvg: number;
  premiumListing: boolean;
  hasVoted: boolean;
  launchWeek: string;
  rank: number;
};

export type ProductDetail = BoardProduct & {
  description: string | null;
  makerName: string | null;
  makerId: string | null;
  createdAt: Date;
};

export type CategoryWithCount = {
  id: string;
  name: string;
  slug: string;
  blurb: string;
  count: number;
};

export type ReviewView = {
  id: string;
  userId: string;
  authorName: string;
  rating: number;
  body: string;
  createdAt: Date;
  isMine: boolean;
};

export type WeekRef = { year: number; week: number };

export type SiteStats = {
  products: number;
  makers: number;
  upvotes: number;
  reviews: number;
};

/* -------------------------------------------------------------------------- */
/* SQL fragments                                                               */
/* -------------------------------------------------------------------------- */

/** Live total for one launch: the historical seed plus every real vote. */
const launchUpvotes = raw<number>`(
  "launches"."seed_upvotes" + (
    select count(*)::int from "votes"
    where "votes"."launch_id" = "launches"."id"
  )
)`;

const liveUpvotes = raw<number>`(
  coalesce((select sum(l.seed_upvotes) from "launches" l where l.product_id = "products"."id"), 0)::int
  + (select count(*)::int from "votes" v join "launches" l on l.id = v.launch_id where l.product_id = "products"."id")
)`;

const reviewCount = raw<number>`(
  select count(*)::int from "reviews"
  where "reviews"."product_id" = "products"."id" and "reviews"."status" = 'visible'
)`;

const reviewRating = raw<number>`(
  select coalesce(avg(r.rating), 0)::float8 from "reviews" r
  where r.product_id = "products"."id" and r.status = 'visible'
)`;

function votedFlag(userId?: string | null) {
  if (!userId) return raw<boolean>`false`;
  return raw<boolean>`exists (
    select 1 from "votes"
    where "votes"."launch_id" = "launches"."id" and "votes"."user_id" = ${userId}
  )`;
}

function weekKey(year: number, week: number) {
  return `${year}-W${String(week).padStart(2, '0')}`;
}

/** Attach category names to a set of products in one extra round trip. */
async function attachCategories<T extends { id: string }>(
  rows: T[],
): Promise<(T & { categories: string[]; categorySlugs: string[] })[]> {
  if (rows.length === 0) return [];
  const links = await db
    .select({
      productId: productCategories.productId,
      name: categories.name,
      slug: categories.slug,
    })
    .from(productCategories)
    .innerJoin(categories, eq(categories.id, productCategories.categoryId))
    .where(
      inArray(
        productCategories.productId,
        rows.map((r) => r.id),
      ),
    )
    .orderBy(asc(categories.name));

  const byProduct = new Map<string, { categories: string[]; categorySlugs: string[] }>();
  for (const link of links) {
    const entry = byProduct.get(link.productId) ?? { categories: [], categorySlugs: [] };
    entry.categories.push(link.name);
    entry.categorySlugs.push(link.slug);
    byProduct.set(link.productId, entry);
  }

  return rows.map((row) => ({
    ...row,
    ...(byProduct.get(row.id) ?? { categories: [], categorySlugs: [] }),
  }));
}

/* -------------------------------------------------------------------------- */
/* Board                                                                       */
/* -------------------------------------------------------------------------- */

export async function getBoard(
  year: number,
  week: number,
  userId?: string | null,
): Promise<BoardProduct[]> {
  const rows = await db
    .select({
      id: products.id,
      launchId: launches.id,
      slug: products.slug,
      name: products.name,
      tagline: products.tagline,
      logoUrl: sqlCoalesce(products.logoUrl),
      website: products.website,
      pricingType: products.pricingType,
      premiumListing: launches.premium,
      upvotes: launchUpvotes,
      reviewCount,
      reviewRatingAvg: reviewRating,
      hasVoted: votedFlag(userId),
    })
    .from(launches)
    .innerJoin(products, eq(products.id, launches.productId))
    .where(
      and(
        eq(launches.year, year),
        eq(launches.week, week),
        eq(products.status, 'approved'),
      ),
    )
    .orderBy(desc(launches.premium), desc(launchUpvotes), asc(products.name));

  const withCategories = await attachCategories(rows);

  return withCategories.map((row, i) => ({
    ...row,
    launchWeek: weekKey(year, week),
    rank: i + 1,
  }));
}

const EMPTY_LOGO = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 56"><rect width="56" height="56" rx="12" fill="#f3f4f6"/><circle cx="28" cy="28" r="9" fill="#d1d5db"/></svg>',
);

function sqlCoalesce(_value: typeof products.logoUrl) {
  return raw<string>`coalesce("products"."logo_url", ${EMPTY_LOGO})`;
}

/** Weeks that actually have launches, newest first. */
export async function getWeekList(limit = 12): Promise<WeekRef[]> {
  const rows = await db
    .selectDistinct({ year: launches.year, week: launches.week })
    .from(launches)
    .innerJoin(products, eq(products.id, launches.productId))
    .where(eq(products.status, 'approved'))
    .orderBy(desc(launches.year), desc(launches.week))
    .limit(limit);
  return rows;
}

export async function getLatestWeek(): Promise<WeekRef | null> {
  const [row] = await getWeekList(1);
  return row ?? null;
}

/* -------------------------------------------------------------------------- */
/* Products                                                                    */
/* -------------------------------------------------------------------------- */

type ListOptions = {
  q?: string;
  category?: string;
  userId?: string | null;
  limit?: number;
  sort?: string;
  pricing?: string;
  platform?: string;
  period?: string;
};

export async function listProducts({
  q,
  category,
  userId,
  limit = 200,
  sort, pricing, platform, period,
}: ListOptions = {}): Promise<BoardProduct[]> {
  const filters = [eq(products.status, 'approved')];
  if (pricing && ['free','freemium','paid','open_source'].includes(pricing)) filters.push(raw`"products".pricing_type::text = ${pricing}`);
  if (platform) filters.push(raw`exists(select 1 from product_details d where d.product_id="products".id and d.data->'platforms' ? ${platform})`);
  const days = ({today:1,week:7,month:30,quarter:90,year:365} as Record<string,number>)[period??''];
  if(days) filters.push(raw`"products".created_at > now() - ${days} * interval '1 day'`);

  if (q?.trim()) {
    const needle = `%${q.trim()}%`;
    filters.push(
      or(
        ilike(products.name, needle),
        ilike(products.tagline, needle),
        raw`exists (
          select 1 from ${productCategories} pc
          join ${categories} c on c.id = pc.category_id
          where pc.product_id = "products"."id" and c.name ilike ${needle}
        )`,
      )!,
    );
  }

  if (category) {
    filters.push(
      raw`exists (
        select 1 from ${productCategories} pc
        join ${categories} c on c.id = pc.category_id
        where pc.product_id = "products"."id" and c.slug = ${category}
      )`,
    );
  }

  const rows = await db
    .select({
      id: products.id,
      launchId: raw<string | null>`(select l.id from ${launches} l where l.product_id = "products"."id" order by l.year desc, l.week desc limit 1)`,
      slug: products.slug,
      name: products.name,
      tagline: products.tagline,
      logoUrl: sqlCoalesce(products.logoUrl),
      website: products.website,
      pricingType: products.pricingType,
      premiumListing: raw<boolean>`coalesce((select l.premium from ${launches} l where l.product_id = "products"."id" order by l.year desc, l.week desc limit 1), false)`,
      upvotes: liveUpvotes,
      reviewCount,
      reviewRatingAvg: reviewRating,
      hasVoted: raw<boolean>`${userId ?? null}::uuid is not null and exists (
        select 1 from ${votes} v join ${launches} l on l.id = v.launch_id
        where l.product_id = "products"."id" and v.user_id = ${userId ?? null}
      )`,
      latestYear: raw<number>`coalesce((select l.year from ${launches} l where l.product_id = "products"."id" order by l.year desc, l.week desc limit 1), 0)`,
      latestWeek: raw<number>`coalesce((select l.week from ${launches} l where l.product_id = "products"."id" order by l.year desc, l.week desc limit 1), 0)`,
    })
    .from(products)
    .where(and(...filters))
    .orderBy(...(sort==='newest'?[desc(products.createdAt)]:sort==='oldest'?[asc(products.createdAt)]:sort==='az'?[asc(products.name)]:sort==='za'?[desc(products.name)]:[desc(liveUpvotes),asc(products.name)]))
    .limit(limit);

  const withCategories = await attachCategories(rows);

  return withCategories.map((row, i) => ({
    ...row,
    launchWeek: weekKey(row.latestYear, row.latestWeek),
    rank: i + 1,
  }));
}

export async function getProductBySlug(
  slug: string,
  userId?: string | null,
): Promise<ProductDetail | null> {
  const [row] = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      tagline: products.tagline,
      description: products.description,
      logoUrl: sqlCoalesce(products.logoUrl),
      website: products.website,
      pricingType: products.pricingType,
      makerId: products.makerId,
      makerName: products.makerName,
      createdAt: products.createdAt,
      launchId: raw<string | null>`(select l.id from ${launches} l where l.product_id = "products"."id" order by l.year desc, l.week desc limit 1)`,
      premiumListing: raw<boolean>`coalesce((select l.premium from ${launches} l where l.product_id = "products"."id" order by l.year desc, l.week desc limit 1), false)`,
      upvotes: liveUpvotes,
      reviewCount,
      reviewRatingAvg: reviewRating,
      hasVoted: raw<boolean>`${userId ?? null}::uuid is not null and exists (
        select 1 from ${votes} v join ${launches} l on l.id = v.launch_id
        where l.product_id = "products"."id" and v.user_id = ${userId ?? null}
      )`,
      latestYear: raw<number>`coalesce((select l.year from ${launches} l where l.product_id = "products"."id" order by l.year desc, l.week desc limit 1), 0)`,
      latestWeek: raw<number>`coalesce((select l.week from ${launches} l where l.product_id = "products"."id" order by l.year desc, l.week desc limit 1), 0)`,
    })
    .from(products)
    .where(and(eq(products.slug, slug), eq(products.status, 'approved')))
    .limit(1);

  if (!row) return null;

  const withCategories = await attachCategories([row]);
  const withRank = withCategories[0];

  // Rank inside its own launch week, so "Rank #4" matches the board the product appears on.
  let rank = 1;
  if (row.latestYear) {
    const board = await getBoard(row.latestYear, row.latestWeek);
    const index = board.findIndex((p) => p.id === row.id);
    if (index >= 0) rank = index + 1;
  }

  return {
    ...withRank,
    rank,
    launchWeek: weekKey(row.latestYear, row.latestWeek),
  };
}

export async function getRelatedProducts(
  productId: string,
  limit = 4,
): Promise<BoardProduct[]> {
  const rows = await db
    .select({
      id: products.id,
      launchId: raw<string | null>`(select l.id from ${launches} l where l.product_id = "products"."id" order by l.year desc, l.week desc limit 1)`,
      slug: products.slug,
      name: products.name,
      tagline: products.tagline,
      logoUrl: sqlCoalesce(products.logoUrl),
      website: products.website,
      pricingType: products.pricingType,
      premiumListing: raw<boolean>`false`,
      upvotes: liveUpvotes,
      reviewCount,
      reviewRatingAvg: reviewRating,
      hasVoted: raw<boolean>`false`,
    })
    .from(products)
    .where(
      and(
        eq(products.status, 'approved'),
        raw`"products"."id" <> ${productId}`,
        raw`exists (
          select 1 from ${productCategories} a
          join ${productCategories} b on b.category_id = a.category_id
          where a.product_id = ${productId} and b.product_id = "products"."id"
        )`,
      ),
    )
    .orderBy(desc(liveUpvotes))
    .limit(limit);

  const withCategories = await attachCategories(rows);
  return withCategories.map((row, i) => ({
    ...row,
    launchWeek: '',
    rank: i + 1,
  }));
}

/* -------------------------------------------------------------------------- */
/* Categories                                                                  */
/* -------------------------------------------------------------------------- */

export async function getCategories(includeEmpty = false): Promise<CategoryWithCount[]> {
  const rows = await db
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      blurb: categories.blurb,
      count: raw<number>`(
        select count(*)::int from ${productCategories} pc
        join ${products} p on p.id = pc.product_id
        where pc.category_id = "categories"."id" and p.status = 'approved'
      )`,
    })
    .from(categories)
    .orderBy(asc(categories.name));

  return includeEmpty ? rows : rows.filter((row) => row.count > 0);
}

export async function getCategoryBySlug(slug: string) {
  const [row] = await db
    .select()
    .from(categories)
    .where(eq(categories.slug, slug))
    .limit(1);
  return row ?? null;
}

/* -------------------------------------------------------------------------- */
/* Reviews                                                                     */
/* -------------------------------------------------------------------------- */

export async function getReviews(
  productId: string,
  userId?: string | null,
): Promise<ReviewView[]> {
  const rows = await db
    .select({
      id: reviews.id,
      userId: reviews.userId,
      authorName: reviews.authorName,
      rating: reviews.rating,
      body: reviews.body,
      createdAt: reviews.createdAt,
    })
    .from(reviews)
    .where(and(eq(reviews.productId, productId), eq(reviews.status, 'visible')))
    .orderBy(desc(reviews.createdAt))
    .limit(50);

  return rows.map((row) => ({ ...row, isMine: Boolean(userId) && row.userId === userId }));
}

/* -------------------------------------------------------------------------- */
/* Maker + admin views                                                         */
/* -------------------------------------------------------------------------- */

export type MakerProduct = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  status: 'draft' | 'pending' | 'approved' | 'rejected';
  logoUrl: string;
  upvotes: number;
  reviewCount: number;
  createdAt: Date;
  launchWeek: string;
};

export async function getMakerProducts(userId: string): Promise<MakerProduct[]> {
  const rows = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      tagline: products.tagline,
      status: products.status,
      logoUrl: sqlCoalesce(products.logoUrl),
      createdAt: products.createdAt,
      upvotes: liveUpvotes,
      reviewCount,
      latestYear: raw<number>`coalesce((select l.year from ${launches} l where l.product_id = "products"."id" order by l.year desc, l.week desc limit 1), 0)`,
      latestWeek: raw<number>`coalesce((select l.week from ${launches} l where l.product_id = "products"."id" order by l.year desc, l.week desc limit 1), 0)`,
    })
    .from(products)
    .where(eq(products.makerId, userId))
    .orderBy(desc(products.createdAt));

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    status: row.status,
    logoUrl: row.logoUrl,
    upvotes: row.upvotes,
    reviewCount: row.reviewCount,
    createdAt: row.createdAt,
    launchWeek: weekKey(row.latestYear, row.latestWeek),
  }));
}

export async function getProductById(id: string) {
  const [row] = await db.select().from(products).where(eq(products.id, id)).limit(1);
  return row ?? null;
}

export async function getPendingProducts(): Promise<MakerProduct[]> {
  const rows = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      tagline: products.tagline,
      status: products.status,
      logoUrl: sqlCoalesce(products.logoUrl),
      createdAt: products.createdAt,
      upvotes: liveUpvotes,
      reviewCount,
      makerName: products.makerName,
      website: products.website,
    })
    .from(products)
    .where(eq(products.status, 'pending'))
    .orderBy(asc(products.createdAt));

  return rows.map((row) => ({
    ...row,
    launchWeek: '',
  })) as (MakerProduct & { makerName: string | null; website: string })[];
}

/* -------------------------------------------------------------------------- */
/* Stats                                                                       */
/* -------------------------------------------------------------------------- */

export async function getSiteStats(): Promise<SiteStats> {
  const [row] = await db
    .select({
      products: raw<number>`(select count(*)::int from ${products} where status = 'approved')`,
      makers: raw<number>`(select count(distinct maker_id)::int from ${products} where status = 'approved' and maker_id is not null)`,
      upvotes: raw<number>`(
        coalesce((select sum(seed_upvotes) from ${launches}), 0)::int
        + (select count(*)::int from ${votes})
      )`,
      reviews: raw<number>`(select count(*)::int from ${reviews} where status = 'visible')`,
    })
    .from(products)
    .limit(1);

  return row ?? { products: 0, makers: 0, upvotes: 0, reviews: 0 };
}

/** Total upvotes for one week — used in the homepage summary sentence. */
export async function getWeekUpvoteTotal(year: number, week: number): Promise<number> {
  const [row] = await db
    .select({
      total: raw<number>`(
        coalesce((select sum(l.seed_upvotes) from ${launches} l where l.year = ${year} and l.week = ${week}), 0)::int
        + (select count(*)::int from ${votes} v join ${launches} l on l.id = v.launch_id where l.year = ${year} and l.week = ${week})
      )`,
    })
    .from(launches)
    .limit(1);

  return row?.total ?? 0;
}
