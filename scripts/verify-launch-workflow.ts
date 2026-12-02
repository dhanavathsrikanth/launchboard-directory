import '../lib/env';
import assert from 'node:assert/strict';
import {sql} from '../lib/db';
import {reviewSubmission} from '../lib/db/writes';
import {safeProductImage} from '../lib/product-media';

async function main() {
  const productId = process.argv[2];
  assert.match(productId ?? '', /^[0-9a-f-]{36}$/i, 'Pass the test product id.');
  const rows = await sql`select p.id,p.slug,p.name,p.status,p.logo_url,d.data,
    (select count(*)::int from product_categories pc where pc.product_id=p.id) as categories,
    (select count(*)::int from launches l where l.product_id=p.id) as launches
    from products p join product_details d on d.product_id=p.id where p.id=${productId}::uuid`;
  assert.equal(rows.length,1);
  const row = rows[0];
  assert.match(String(row.name),/^Launch workflow test/,'Only inspect the labeled test launch.');
  assert.equal(row.status,'pending');
  assert.equal(row.launches,0,'Unapproved launches must not appear on the weekly board.');
  assert.equal(row.categories,1);
  assert.equal(safeProductImage(String(row.logo_url)),true);
  const details = row.data as {screenshots:string[];seoTitle:string;seoDescription:string};
  assert.equal(details.screenshots.length,1);
  assert.equal(safeProductImage(details.screenshots[0]),true);
  assert.ok(details.seoTitle && details.seoDescription);
  console.log('PASS: submitted status, logo, screenshot, category and search metadata persist; no public launch exists.');
  // Exercise the actual SQL with a nonexistent id. No products or notifications are changed.
  const missingId = crypto.randomUUID();
  const existing = await sql`select id from products where id=${missingId}::uuid`;
  assert.equal(existing.length,0);
  for (const decision of ['approve','reject'] as const) {
    assert.equal(await reviewSubmission(missingId,decision,'No-op integration check.',crypto.randomUUID()),false);
  }
  console.log('PASS: moderation SQL compiles and missing submissions cannot create launches or notifications.');
  console.log('Test launch slug:', String(row.slug));
}
main().catch(error => { console.error(error instanceof Error ? error.message : 'Workflow check failed.'); process.exitCode=1; });
