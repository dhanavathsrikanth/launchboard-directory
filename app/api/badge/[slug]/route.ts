import { getProductBySlug } from '@/lib/db/queries';
import { hasLaunchStarted } from '@/lib/launch-policy';
import { getReadinessAudit } from '@/lib/agent-telemetry-db';
import { isBadgeTheme, isBadgeVariant, renderBadgeSvg } from '@/lib/launch-badges';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const { searchParams } = new URL(request.url);
  const rawVariant = searchParams.get('variant');
  const rawTheme = searchParams.get('theme');
  const variant = isBadgeVariant(rawVariant) ? rawVariant : 'listed';
  const theme = isBadgeTheme(rawTheme) ? rawTheme : 'dark';

  const product = await getProductBySlug(slug);
  const audit = product ? await getReadinessAudit(product.id) : null;

  const { svg } = renderBadgeSvg({
    name: product?.name ?? 'Product',
    variant: product ? variant : 'listed',
    theme,
    rank: product?.rank ?? 1,
    launchWeek: product?.launchWeek ?? '',
    weekClosed: Boolean(product?.rankFinalized),
    hasLaunched: product ? hasLaunchStarted(product.launchWeek) : false,
    upvotes: product?.upvotes ?? 0,
    reviewCount: product?.reviewCount ?? 0,
    reviewAvg: product?.reviewRatingAvg ?? 0,
    readinessScore: audit?.totalScore ?? null,
  });

  return new Response(svg, {
    headers: {
      'content-type': 'image/svg+xml; charset=utf-8',
      'cache-control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=600',
      'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      'x-content-type-options': 'nosniff',
    },
  });
}
