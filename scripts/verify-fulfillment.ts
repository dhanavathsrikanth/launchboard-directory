import '../lib/env';
import assert from 'node:assert/strict';
import { sql } from '../lib/db';

const base = process.env.AI_CHECK_URL ?? 'http://localhost:3003';

async function main() {
  const [dsCount] = await sql`select count(*)::int as c from directory_submissions`;
  const cols = await sql`
    select column_name
    from information_schema.columns
    where table_name = 'service_requests'
      and column_name in ('product_id', 'target_count', 'admin_summary')
  `;
  assert.equal(cols.length, 3, 'Expected product_id, target_count, admin_summary on service_requests');
  console.log('Fulfillment tables reachable:', {
    deliverables: Number(dsCount?.c ?? 0),
    serviceRequestCols: cols.map((c) => String(c.column_name)),
  });

  let serverUp = false;
  try {
    const ping = await fetch(`${base}/api/mcp`, { signal: AbortSignal.timeout(4000) });
    serverUp = ping.ok;
  } catch {
    serverUp = false;
  }

  if (!serverUp) {
    console.log(`Skipping live HTTP fulfillment checks (no server listening at ${base}).`);
    return;
  }

  const unauth = await fetch(`${base}/api/deliverables/00000000-0000-4000-8000-000000000001/verify`, {
    method: 'POST',
    signal: AbortSignal.timeout(10000),
  });
  assert.equal(unauth.status, 401, 'Unauthenticated deliverable verification must return 401');
  console.log('PASS: fulfillment auth and schema checks passed.');
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
