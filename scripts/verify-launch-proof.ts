import '../lib/env';
import assert from 'node:assert/strict';
import { sql } from '../lib/db';

const base = process.env.AI_CHECK_URL ?? 'http://localhost:3003';

async function main() {
  const cols = await sql`
    select column_name
    from information_schema.columns
    where table_name = 'launches'
      and column_name in ('final_rank', 'final_upvotes', 'finalized_at')
  `;
  assert.equal(cols.length, 3, 'Expected final_rank, final_upvotes, finalized_at on launches');
  console.log('Launch snapshot columns present:', cols.map((c) => String(c.column_name)));

  let serverUp = false;
  try {
    const ping = await fetch(`${base}/api/mcp`, { signal: AbortSignal.timeout(4000) });
    serverUp = ping.ok;
  } catch {
    serverUp = false;
  }

  if (!serverUp) {
    console.log(`Skipping live HTTP badge/card checks (no server listening at ${base}).`);
    return;
  }

  const approved = await sql`select slug from products where status = 'approved' order by created_at asc limit 1`;
  if (approved[0]) {
    const slug = String(approved[0].slug);

    const badgeRes = await fetch(`${base}/api/badge/${encodeURIComponent(slug)}?variant=rank&theme=gold`);
    assert.equal(badgeRes.status, 200);
    assert.match(badgeRes.headers.get('content-type') ?? '', /image\/svg\+xml/);
    assert.ok((await badgeRes.text()).includes('Launchboard'));

    const cardRes = await fetch(`${base}/api/product-card/${encodeURIComponent(slug)}?variant=milestone&format=square&download=1`);
    assert.equal(cardRes.status, 200);
    assert.match(cardRes.headers.get('content-type') ?? '', /image\/png/);
    assert.match(cardRes.headers.get('content-disposition') ?? '', /attachment;/);
    await cardRes.arrayBuffer();
    console.log('PASS: dynamic SVG badge and downloadable milestone card verified.');
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
