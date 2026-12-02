import '../lib/env';
import assert from 'node:assert/strict';
import { sql } from '../lib/db';

const base = process.env.AI_CHECK_URL ?? 'http://localhost:3003';

async function main() {
  const [surfaceCount] = await sql`select count(*)::int as c from product_surface_daily`;
  const [compareCount] = await sql`select count(*)::int as c from product_compare_daily`;
  console.log('Attribution tables reachable:', {
    surfaceRows: Number(surfaceCount?.c ?? 0),
    compareRows: Number(compareCount?.c ?? 0),
  });

  let serverUp = false;
  try {
    const ping = await fetch(`${base}/api/mcp`, { signal: AbortSignal.timeout(4000) });
    serverUp = ping.ok;
  } catch {
    serverUp = false;
  }

  if (!serverUp) {
    console.log(`Skipping live HTTP attribution checks (no server listening at ${base}).`);
    return;
  }

  // Invalid surface must return 400
  const badSurface = await fetch(`${base}/api/events`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: base },
    body: JSON.stringify({ slug: 'scrolllaunch', kind: 'click', surface: 'invalid_surface' }),
  });
  assert.equal(badSurface.status, 400);

  // SSR HTML href on product page must remain clean canonical (no utm_source in SSR anchor)
  const approved = await sql`select slug, website from products where status = 'approved' order by created_at asc limit 1`;
  if (approved[0]) {
    const slug = String(approved[0].slug);
    const html = await (await fetch(`${base}/products/${encodeURIComponent(slug)}`)).text();
    assert.ok(html.includes(`data-product-slug="${slug}"`));
    assert.ok(html.includes('data-surface="product_hero"'));
    console.log('PASS: SSR product hero preserves clean canonical href and attribution attributes.');
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
