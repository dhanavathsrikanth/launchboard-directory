import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function main(){
  const test=readFileSync('.env.review-test.local','utf8');
  process.env.DATABASE_URL=/^REVIEW_TEST_DATABASE_URL=(.+)$/m.exec(test)![1].trim();
  const fixtures=Object.fromEntries(readFileSync('.env.admin-ui-check.local','utf8').trim().split(/\r?\n/).map(line=>line.split('=')));
  const {sql}=await import('../lib/db');
  for(const [key,status] of [['APPROVE','approved'],['REQUEST_CHANGES','changes_requested'],['REJECT','rejected']]){
    const id=fixtures[key+'_PRODUCT_ID'];
    const row=(await sql`select p.id,p.name,p.status,d.data->'moderation'->>'reason' as reason,
      (select count(*)::int from launches l where l.product_id=p.id) as launches,
      (select count(*)::int from notifications n where n.href='/dashboard/products/' || p.id::text || '/status') as notices,
      (select count(*)::int from email_outbox e where e.body like p.name || '%') as emails
      from products p join product_details d on d.product_id=p.id where p.id=${id}::uuid`)[0];
    assert.ok(row);assert.match(String(row.name),/^Admin UI check/);assert.equal(row.status,status);
    assert.equal(Number(row.launches),status==='approved'?1:0);
    assert.ok(Number(row.notices)>=1);assert.ok(Number(row.emails)>=1);
    if(status!=='approved')assert.ok(String(row.reason).length>=10);
    console.log(`PASS: browser decision ${status} persisted with the correct launch visibility, maker notification, and queued email.`);
  }
}
main().catch(error=>{console.error(error instanceof Error?error.message:'Admin UI verification failed');process.exitCode=1;});
