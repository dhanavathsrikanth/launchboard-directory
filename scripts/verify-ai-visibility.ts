import '../lib/env';
import assert from 'node:assert/strict';
import { sql } from '../lib/db';

const base = process.env.AI_CHECK_URL ?? 'http://localhost:3003';

async function main() {
  // 1. Check tables exist and query cleanly
  const [dailyCount] = await sql`select count(*)::int as c from product_agent_daily`;
  const [queryCount] = await sql`select count(*)::int as c from product_agent_queries`;
  const [auditCount] = await sql`select count(*)::int as c from product_readiness_audits`;
  console.log('DB tables reachable:', {
    dailyRows: Number(dailyCount?.c ?? 0),
    queryRows: Number(queryCount?.c ?? 0),
    auditRows: Number(auditCount?.c ?? 0),
  });

  // 2. If server URL is reachable, exercise live telemetry and auth protection
  let serverUp = false;
  try {
    const ping = await fetch(`${base}/api/mcp`, { signal: AbortSignal.timeout(4000) });
    serverUp = ping.ok;
  } catch {
    serverUp = false;
  }

  if (!serverUp) {
    console.log(`Skipping live HTTP checks (no server listening at ${base}).`);
    return;
  }

  // Unauthenticated readiness check must reject with 401
  const unauth = await fetch(`${base}/api/readiness/scrolllaunch`, {
    method: 'POST',
    signal: AbortSignal.timeout(10000),
  });
  assert.equal(unauth.status, 401, 'Unauthenticated readiness check must return 401');

  // Hit MCP product + search and Markdown twin, then verify telemetry increments
  const approved = await sql`select id, slug from products where status = 'approved' order by created_at asc limit 1`;
  if (approved[0]) {
    const id = String(approved[0].id);
    const slug = String(approved[0].slug);

    const beforeRows = await sql`
      select coalesce(sum(hits), 0)::int as hits
      from product_agent_daily
      where product_id = ${id}::uuid
        and day = to_char(now() at time zone 'UTC', 'YYYY-MM-DD')
    `;
    const beforeHits = Number(beforeRows[0]?.hits ?? 0);

    const mdRes = await fetch(`${base}/api/md/${encodeURIComponent(slug)}`, {
      headers: { 'user-agent': 'ChatGPT-User/1.0' },
      signal: AbortSignal.timeout(15000),
    });
    assert.equal(mdRes.status, 200);

    const mcpRes = await fetch(`${base}/api/mcp`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'user-agent': 'Perplexity-User/1.0',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name: 'product', arguments: { slug } },
      }),
      signal: AbortSignal.timeout(15000),
    });
    assert.equal(mcpRes.status, 200);

    // Give after() a brief moment to commit
    await new Promise((r) => setTimeout(r, 800));

    const afterRows = await sql`
      select coalesce(sum(hits), 0)::int as hits
      from product_agent_daily
      where product_id = ${id}::uuid
        and day = to_char(now() at time zone 'UTC', 'YYYY-MM-DD')
    `;
    const afterHits = Number(afterRows[0]?.hits ?? 0);
    assert.ok(afterHits >= beforeHits + 2, `Expected at least +2 agent hits (${beforeHits} -> ${afterHits})`);
    console.log(`PASS: live telemetry incremented (${beforeHits} -> ${afterHits})`);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
