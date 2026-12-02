import { ImageResponse } from 'next/og';
import { getPublicProduct } from '@/lib/public-products';
import { hasLaunchStarted } from '@/lib/launch-policy';
import { getReadinessAudit } from '@/lib/agent-telemetry-db';
import { safeFetch } from '@/lib/safe-fetch';
import { sql } from '@/lib/db';

const BITMAP_DATA = /^data:image\/(png|jpeg|jpg|webp);base64,/i;

async function resolveSafeLogo(slug: string, rawLogoUrl: string): Promise<string | null> {
  try {
    if (BITMAP_DATA.test(rawLogoUrl)) return rawLogoUrl;
    if (rawLogoUrl.includes('/api/product-logo/')) {
      const rows = await sql`select logo_url from products where slug = ${slug} and status = 'approved' limit 1`;
      const stored = String(rows[0]?.logo_url ?? '');
      return BITMAP_DATA.test(stored) ? stored : null;
    }
    if (/^https:\/\//i.test(rawLogoUrl)) {
      const img = await safeFetch(rawLogoUrl, 0, { binary: true, timeout: 2500, maxBytes: 300_000 });
      const mime = String(img.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
      if (img.status === 200 && ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(mime)) {
        return `data:${mime};base64,${img.body}`;
      }
    }
  } catch {
    // Slow or unreachable logos fall back to monogram tile cleanly.
  }
  return null;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const data = await getPublicProduct(slug);
  if (!data) return new Response(null, { status: 404 });

  const { searchParams } = new URL(request.url);
  const variant = searchParams.get('variant') === 'milestone' ? 'milestone' : 'og';
  const square = searchParams.get('format') === 'square';
  const download = searchParams.get('download') === '1';

  const { product, facts: f } = data;
  const [logoSrc, audit] = await Promise.all([
    resolveSafeLogo(slug, f.logoUrl),
    getReadinessAudit(product.id),
  ]);

  const width = square ? 1080 : 1200;
  const height = square ? 1080 : 630;
  const launched = hasLaunchStarted(product.launchWeek);
  const rankLabel =
    launched && product.rank > 0
      ? product.rankFinalized
        ? `#${product.rank} · ${product.launchWeek}`
        : `Live #${product.rank} · ${product.launchWeek}`
      : product.launchWeek || 'Launchboard';
  const aiReady = (audit?.totalScore ?? 0) >= 85;
  const darkTheme = variant === 'milestone';

  const bg = darkTheme ? '#101828' : '#f7f8fa';
  const ink = darkTheme ? '#ffffff' : '#17202f';
  const muted = darkTheme ? '#aeb9cb' : '#667085';
  const pillBg = darkTheme ? '#1f2937' : '#ffffff';
  const pillBorder = darkTheme ? '#334155' : '#e4e7ec';

  const response = new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          width: '100%',
          height: '100%',
          background: bg,
          padding: square ? 78 : 66,
          flexDirection: 'column',
          justifyContent: 'space-between',
          borderLeft: '14px solid #e3b65a',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            {logoSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoSrc}
                alt=""
                width={76}
                height={76}
                style={{ borderRadius: 18, objectFit: 'cover', border: `1px solid ${pillBorder}` }}
              />
            ) : (
              <div
                style={{
                  display: 'flex',
                  width: 76,
                  height: 76,
                  borderRadius: 18,
                  background: '#e3b65a',
                  color: '#101828',
                  fontSize: 32,
                  fontWeight: 800,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {f.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', fontSize: 24, fontWeight: 600, color: muted }}>
                Launchboard · {f.pricingLabel}
              </div>
              <div style={{ display: 'flex', fontSize: 20, color: '#e3b65a', fontWeight: 700 }}>
                {rankLabel}
              </div>
            </div>
          </div>
          {aiReady ? (
            <div
              style={{
                display: 'flex',
                padding: '10px 18px',
                borderRadius: 999,
                background: '#087f70',
                color: '#ffffff',
                fontSize: 20,
                fontWeight: 700,
              }}
            >
              AI-Ready {audit?.totalScore}/100
            </div>
          ) : null}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div style={{ display: 'flex', fontSize: square ? 70 : 62, fontWeight: 800, color: ink, lineHeight: 1.1 }}>
            {f.name}
          </div>
          <div style={{ display: 'flex', fontSize: square ? 34 : 30, lineHeight: 1.4, color: muted }}>
            {f.tagline}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            <div
              style={{
                display: 'flex',
                padding: '10px 18px',
                borderRadius: 12,
                background: pillBg,
                border: `1px solid ${pillBorder}`,
                color: ink,
                fontSize: 22,
                fontWeight: 700,
              }}
            >
              ▲ {f.upvotes} {f.upvotes === 1 ? 'upvote' : 'upvotes'}
            </div>
            {f.reviews > 0 && f.rating !== null ? (
              <div
                style={{
                  display: 'flex',
                  padding: '10px 18px',
                  borderRadius: 12,
                  background: pillBg,
                  border: `1px solid ${pillBorder}`,
                  color: ink,
                  fontSize: 22,
                  fontWeight: 700,
                }}
              >
                ★ {f.rating.toFixed(1)} ({f.reviews})
              </div>
            ) : null}
          </div>
          <div style={{ display: 'flex', fontSize: 22, color: muted }}>
            {f.categories.slice(0, 3).join(' · ')}
          </div>
        </div>
      </div>
    ),
    { width, height },
  );

  response.headers.set('cache-control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=600');
  if (download) {
    const safeSlug = slug.replace(/[^a-z0-9_-]/gi, '') || 'product';
    response.headers.set('content-disposition', `attachment; filename="${safeSlug}-launchboard-${variant}.png"`);
  }
  return response;
}
