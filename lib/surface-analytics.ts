import 'server-only';
import { sql } from './db';
import { dateWindow } from './workspace-view';
import type { DiscoverySurface } from './attribution';

const MISSING_SCHEMA = new Set(['42P01', '42703']);
function isMissingSchema(err: unknown): boolean {
  const code =
    (err as { code?: string; cause?: { code?: string } })?.code ??
    (err as { cause?: { code?: string } })?.cause?.code;
  return Boolean(code && MISSING_SCHEMA.has(code));
}

export interface SurfaceAnalyticsData {
  bySurface: { surface: DiscoverySurface; views: number; clicks: number }[];
  badgeReferrals: number;
  comparePairs: {
    productSlug: string;
    productName: string;
    rivalSlug: string;
    rivalName: string;
    views: number;
    clicks: number;
    rivalClicks: number;
  }[];
  totalSurfaceClicks: number;
}

export async function getSurfaceAnalytics(
  userId: string,
  days = 30,
  productId = '',
): Promise<SurfaceAnalyticsData> {
  const since = dateWindow(days)[0];
  const empty: SurfaceAnalyticsData = {
    bySurface: [],
    badgeReferrals: 0,
    comparePairs: [],
    totalSurfaceClicks: 0,
  };

  try {
    const [surfaceRows, compareRows] = await Promise.all([
      sql`
        select s.surface, s.kind, sum(s.hits)::int as hits
        from product_surface_daily s
        join products p on p.id = s.product_id
        where p.maker_id = ${userId}::uuid
          and s.day >= ${since}
          and (${productId} = '' or p.id::text = ${productId})
        group by s.surface, s.kind
      `,
      sql`
        select
          p.slug as product_slug,
          p.name as product_name,
          r.slug as rival_slug,
          r.name as rival_name,
          sum(c.views)::int as views,
          sum(c.clicks)::int as clicks,
          sum(c.rival_clicks)::int as rival_clicks
        from product_compare_daily c
        join products p on p.id = c.product_id
        join products r on r.id = c.rival_id
        where p.maker_id = ${userId}::uuid
          and c.day >= ${since}
          and (${productId} = '' or p.id::text = ${productId})
        group by p.slug, p.name, r.slug, r.name
        order by views desc, clicks desc
        limit 20
      `,
    ]);

    const surfaceMap = new Map<DiscoverySurface, { views: number; clicks: number }>();
    let badgeReferrals = 0;
    let totalSurfaceClicks = 0;

    for (const row of surfaceRows) {
      const surface = String(row.surface) as DiscoverySurface;
      const kind = String(row.kind);
      const hits = Number(row.hits ?? 0);
      if (kind === 'badge_referral') {
        badgeReferrals += hits;
        continue;
      }
      const entry = surfaceMap.get(surface) ?? { views: 0, clicks: 0 };
      if (kind === 'view') entry.views += hits;
      else if (kind === 'click') {
        entry.clicks += hits;
        totalSurfaceClicks += hits;
      }
      surfaceMap.set(surface, entry);
    }

    const bySurface = [...surfaceMap.entries()]
      .map(([surface, counts]) => ({ surface, ...counts }))
      .sort((a, b) => b.clicks - a.clicks || b.views - a.views);

    const comparePairs = compareRows.map((row) => ({
      productSlug: String(row.product_slug),
      productName: String(row.product_name),
      rivalSlug: String(row.rival_slug),
      rivalName: String(row.rival_name),
      views: Number(row.views ?? 0),
      clicks: Number(row.clicks ?? 0),
      rivalClicks: Number(row.rival_clicks ?? 0),
    }));

    return { bySurface, badgeReferrals, comparePairs, totalSurfaceClicks };
  } catch (err) {
    if (!isMissingSchema(err)) console.error('Surface analytics query error:', err);
    return empty;
  }
}
