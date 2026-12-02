import { cookies } from 'next/headers';
import { after, NextRequest, NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { sql } from '@/lib/db';
import { isDiscoverySurface, sanitizeContext, type DiscoverySurface } from '@/lib/attribution';

const recentSurfaceHits = new Map<string, number>();

function allowSurfaceHit(key: string, now = Date.now()): boolean {
  if (recentSurfaceHits.size >= 4000) {
    for (const [k, at] of recentSurfaceHits) {
      if (now - at > 300_000) recentSurfaceHits.delete(k);
    }
    if (recentSurfaceHits.size >= 4000) {
      const oldest = recentSurfaceHits.keys().next().value;
      if (oldest) recentSurfaceHits.delete(oldest);
    }
  }
  const prev = recentSurfaceHits.get(key);
  if (prev !== undefined && now - prev < 300_000) return false;
  recentSurfaceHits.set(key, now);
  return true;
}

const MISSING_SCHEMA = new Set(['42P01', '42703']);

async function recordSurfaceAndCompare({
  slug,
  kind,
  surface,
  context,
  visitorHash,
  rivalSlug,
  comparePair,
}: {
  slug: string;
  kind: 'view' | 'click' | 'badge_referral';
  surface: DiscoverySurface;
  context: string;
  visitorHash: string;
  rivalSlug?: string;
  comparePair?: [string, string];
}) {
  if (!allowSurfaceHit(`${visitorHash}|${slug}|${kind}|${surface}|${context}`)) return;
  try {
    const prod = await sql`select id from products where slug = ${slug} and status = 'approved' limit 1`;
    const productId = prod[0]?.id ? String(prod[0].id) : '';
    if (!productId) return;

    await sql`
      insert into product_surface_daily (product_id, day, kind, surface, context, hits)
      values (${productId}::uuid, to_char(now() at time zone 'UTC', 'YYYY-MM-DD'), ${kind}, ${surface}, ${context}, 1)
      on conflict (product_id, day, kind, surface, context)
      do update set hits = product_surface_daily.hits + 1
    `;

    if (kind === 'badge_referral') {
      await sql`
        insert into product_surface_daily (product_id, day, kind, surface, context, hits)
        values (${productId}::uuid, to_char(now() at time zone 'UTC', 'YYYY-MM-DD'), 'view', ${surface}, ${context}, 1)
        on conflict (product_id, day, kind, surface, context)
        do update set hits = product_surface_daily.hits + 1
      `;
    }

    if (surface === 'compare_page' && kind === 'click' && rivalSlug && rivalSlug !== slug) {
      const rivalRows = await sql`select id from products where slug = ${rivalSlug} and status = 'approved' limit 1`;
      const rivalId = rivalRows[0]?.id ? String(rivalRows[0].id) : '';
      if (rivalId) {
        await sql`
          insert into product_compare_daily (product_id, rival_id, day, views, clicks, rival_clicks)
          values
            (${productId}::uuid, ${rivalId}::uuid, to_char(now() at time zone 'UTC', 'YYYY-MM-DD'), 0, 1, 0),
            (${rivalId}::uuid, ${productId}::uuid, to_char(now() at time zone 'UTC', 'YYYY-MM-DD'), 0, 0, 1)
          on conflict (product_id, rival_id, day)
          do update set
            clicks = product_compare_daily.clicks + excluded.clicks,
            rival_clicks = product_compare_daily.rival_clicks + excluded.rival_clicks
        `;
      }
    } else if (surface === 'compare_page' && (kind === 'view' || kind === 'badge_referral') && comparePair) {
      const [slugA, slugB] = comparePair;
      if (slugA && slugB && slugA !== slugB) {
        const pairRows = await sql`
          select id, slug from products
          where slug in (${slugA}, ${slugB}) and status = 'approved'
        `;
        const aId = pairRows.find((r) => String(r.slug) === slugA)?.id;
        const bId = pairRows.find((r) => String(r.slug) === slugB)?.id;
        if (aId && bId) {
          await sql`
            insert into product_compare_daily (product_id, rival_id, day, views, clicks, rival_clicks)
            values
              (${String(aId)}::uuid, ${String(bId)}::uuid, to_char(now() at time zone 'UTC', 'YYYY-MM-DD'), 1, 0, 0),
              (${String(bId)}::uuid, ${String(aId)}::uuid, to_char(now() at time zone 'UTC', 'YYYY-MM-DD'), 1, 0, 0)
            on conflict (product_id, rival_id, day)
            do update set views = product_compare_daily.views + 1
          `;
        }
      }
    }
  } catch (err) {
    const code = (err as { code?: string; cause?: { code?: string } })?.code ?? (err as { cause?: { code?: string } })?.cause?.code;
    if (!code || !MISSING_SCHEMA.has(code)) {
      console.error('Surface attribution telemetry error:', err);
    }
  }
}

export async function POST(request: NextRequest) {
  if (request.headers.get('origin') !== request.nextUrl.origin) return new Response(null, { status: 403 });
  const body = await request.json().catch(() => null);
  if (
    !body ||
    typeof body.slug !== 'string' ||
    body.slug.length > 200 ||
    !['view', 'click', 'badge_referral'].includes(body.kind)
  ) {
    return new Response(null, { status: 400 });
  }
  if (body.surface !== undefined && !isDiscoverySurface(body.surface)) {
    return new Response(null, { status: 400 });
  }

  const kind = body.kind as 'view' | 'click' | 'badge_referral';
  const eventKind = kind === 'badge_referral' ? 'view' : kind;
  const surface: DiscoverySurface = isDiscoverySurface(body.surface) ? body.surface : 'direct_or_external';
  const context = sanitizeContext(body.context);
  const rivalSlug = typeof body.rivalSlug === 'string' ? body.rivalSlug.slice(0, 200) : undefined;
  const comparePair =
    Array.isArray(body.comparePair) &&
    body.comparePair.length === 2 &&
    typeof body.comparePair[0] === 'string' &&
    typeof body.comparePair[1] === 'string'
      ? ([body.comparePair[0].slice(0, 200), body.comparePair[1].slice(0, 200)] as [string, string])
      : undefined;

  const jar = await cookies();
  const visitor = jar.get('lb_visitor')?.value ?? crypto.randomUUID();
  const hash = createHash('sha256').update(visitor).digest('hex');

  await sql`
    insert into product_events(product_id, kind, day, visitor)
    select id, ${eventKind}, to_char(now() at time zone 'UTC', 'YYYY-MM-DD'), ${hash}
    from products
    where slug = ${body.slug} and status = 'approved'
    on conflict do nothing
  `;

  after(() =>
    recordSurfaceAndCompare({
      slug: body.slug,
      kind,
      surface,
      context,
      visitorHash: hash.slice(0, 16),
      rivalSlug,
      comparePair,
    }),
  );

  const response = NextResponse.json({ ok: true });
  if (!jar.has('lb_visitor')) {
    response.cookies.set('lb_visitor', visitor, {
      httpOnly: true,
      sameSite: 'lax',
      secure: request.nextUrl.protocol === 'https:',
      maxAge: 2592000,
      path: '/',
    });
  }
  return response;
}
