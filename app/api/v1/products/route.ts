import { NextResponse } from 'next/server';
import { getCategories, listProducts } from '@/lib/db/queries';
import { SITE } from '@/lib/site';

export const dynamic = 'force-dynamic';

/** Public read-only product feed: `/api/v1/products?q=&category=&limit=`. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q') ?? undefined;
  const category = searchParams.get('category') ?? undefined;
  const limitParam = Number(searchParams.get('limit') ?? '50');
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 200) : 50;

  const [products, categories] = await Promise.all([
    listProducts({ q, category, limit }),
    getCategories(),
  ]);

  return NextResponse.json(
    {
      site: SITE.name,
      url: SITE.url,
      count: products.length,
      categories: categories.map((entry) => ({
        name: entry.name,
        slug: entry.slug,
        count: entry.count,
      })),
      products: products.map((product) => ({
        id: product.id,
        slug: product.slug,
        name: product.name,
        tagline: product.tagline,
        website: product.website,
        logoUrl: product.logoUrl,
        pricing: product.pricingType,
        categories: product.categories,
        upvotes: product.upvotes,
        reviews: product.reviewCount,
        rating: Number(product.reviewRatingAvg.toFixed(2)),
        premium: product.premiumListing,
        launchWeek: product.launchWeek,
        url: `${SITE.url}/products/${product.slug}`,
        markdown: `${SITE.url}/api/md/${product.slug}`,
      })),
    },
    {
      headers: {
        'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300',
        'access-control-allow-origin': '*',
      },
    },
  );
}
