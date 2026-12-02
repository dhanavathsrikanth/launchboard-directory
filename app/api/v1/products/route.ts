import { after, NextResponse } from 'next/server';
import {publicCatalog} from '@/lib/public-catalog';
import { getCategories, listProducts } from '@/lib/db/queries';
import { SITE } from '@/lib/site';
import { classifyMachineEndpoint } from '@/lib/agent-telemetry';
import { clientKeyFromHeaders, recordAgentMatchBatch } from '@/lib/agent-telemetry-db';

export const dynamic = 'force-dynamic';

/** Public read-only product feed: `/api/v1/products?q=&category=&limit=`. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q') ?? undefined;
  const category = searchParams.get('category') ?? undefined;
  const limitParam = Number(searchParams.get('limit') ?? '50');
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 200) : 50;

  const offset=Math.max(0,Math.min(1000000,parseInt(searchParams.get('offset')??'0')||0));
  const [catalog, categories] = await Promise.all([
    publicCatalog({ q, category, limit,offset }),
    getCategories(),
  ]);

  const cls = classifyMachineEndpoint('rest_api', request.headers.get('user-agent'), request.headers.get('accept'));
  if (!cls.skip && catalog.products.length) {
    const clientKey = clientKeyFromHeaders(request.headers);
    const ids = catalog.products.map((p) => p.id);
    after(() =>
      recordAgentMatchBatch({
        productIds: ids,
        channel: 'rest_api',
        family: cls.family,
        intent: q || category ? 'search_match' : 'leaderboard_hit',
        query: q ?? category ?? undefined,
        clientKey,
      }),
    );
  }

  return NextResponse.json(
    {
      site: SITE.name,
      url: SITE.url,
      count: catalog.products.length,
      hasMore:catalog.hasMore,nextOffset:catalog.nextOffset,
      categories: categories.map((entry) => ({
        name: entry.name,
        slug: entry.slug,
        count: entry.count,
      })),
      products:catalog.products,
    },
    {
      headers: {
        'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300',
        'access-control-allow-origin': '*',
      },
    },
  );
}
