import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { migrate } from 'drizzle-orm/neon-http/migrator';

async function main() {
  const local = readFileSync('.env.local','utf8');
  const testEnv = process.env.REVIEW_TEST_DATABASE_URL ? '' : readFileSync('.env.review-test.local','utf8');
  const url = process.env.REVIEW_TEST_DATABASE_URL || /^REVIEW_TEST_DATABASE_URL=(.+)$/m.exec(testEnv)?.[1]?.trim();
  assert.ok(url, 'Provide REVIEW_TEST_DATABASE_URL for an isolated Neon branch.');
  const production = /^DATABASE_URL=(.+)$/m.exec(local)?.[1]?.trim();
  assert.notEqual(new URL(url).hostname.replace('-pooler',''), new URL(production!).hostname.replace('-pooler',''), 'Refusing to test on the app database.');
  const direct = new URL(url); direct.hostname=direct.hostname.replace('-pooler','');
  process.env.DATABASE_URL=direct.href;
  process.env.NEXT_PUBLIC_SITE_URL='https://review-test.example.com';
  delete process.env.RESEND_API_KEY;
  delete process.env.EMAIL_FROM;
  const client=neon(direct.href);
  await migrate(drizzle(client),{migrationsFolder:'drizzle'});
  console.log('PASS: Drizzle migrations applied on the isolated review test branch.');

  const {sql}=await import('../lib/db');
  const {createSubmission,updateOwnProduct,reviewSubmission}=await import('../lib/db/writes');
  const {dispatchReviewEmails}=await import('../lib/email-outbox');
  const makerId=crypto.randomUUID(),adminId=crypto.randomUUID(),allowlistedId=crypto.randomUUID();
  const token=crypto.randomUUID();
  const makerEmail=`maker-${token}@example.com`, roleEmail=`admin-${token}@example.com`, allowEmail=`allow-${token}@example.com`, unsignedEmail=`unsigned-${token}@example.com`;
  process.env.ADMIN_EMAILS=`${allowEmail.toUpperCase()}, ${allowEmail}, ${unsignedEmail}`;
  await sql`insert into neon_auth."user"(id,name,email,"emailVerified",role) values
    (${makerId}::uuid,'Review test maker',${makerEmail},true,null),
    (${adminId}::uuid,'Review test admin',${roleEmail},true,'admin'),
    (${allowlistedId}::uuid,'Allowlisted test admin',${allowEmail},true,null)`;
  const base={name:`Review notification test ${token}`,tagline:'Isolated review integration check',description:'Test listing',website:'https://example.com',logoUrl:'',pricingType:'free' as const,categoryIds:[],makerId,makerName:'Review test maker'};
  const id=await createSubmission({...base,status:'draft'});
  assert.equal(Number((await sql`select count(*)::int as count from notifications where user_id=${adminId}::uuid`)[0].count),0);
  assert.equal(Number((await sql`select count(*)::int as count from email_outbox`)[0].count),0);
  assert.equal(await updateOwnProduct(id,crypto.randomUUID(),{...base,status:'pending'}),false);
  assert.equal(await updateOwnProduct(id,makerId,{...base,status:'pending'}),true);
  for (const userId of [adminId,allowlistedId]) {
    const alerts=await sql`select message,href from notifications where user_id=${userId}::uuid`;
    assert.equal(alerts.length,1);
    assert.equal(alerts[0].href,`/admin/products/${id}`);
    assert.match(String(alerts[0].message),/waiting for review/);
  }
  for (const recipient of [roleEmail,allowEmail,unsignedEmail]) assert.equal(Number((await sql`select count(*)::int as count from email_outbox where recipient=${recipient}`)[0].count),1);
  assert.equal((await dispatchReviewEmails()).configured,false);
  console.log('PASS: drafts/unauthorized edits are quiet; submission alerts reach role and allowlisted admins with exact links; missing email config preserves the queue.');

  const reason='Please add screenshots showing how the product works.';
  assert.equal(await reviewSubmission(id,'request_changes',reason,adminId),true);
  assert.equal((await sql`select status from products where id=${id}::uuid`)[0].status,'changes_requested');
  assert.equal(Number((await sql`select count(*)::int as count from launches where product_id=${id}::uuid`)[0].count),0);
  assert.equal(await reviewSubmission(id,'approve','',adminId),false);
  const notification=(await sql`select message,href from notifications where user_id=${makerId}::uuid`)[0];
  assert.ok(String(notification.message).includes(reason));
  assert.equal(notification.href,`/dashboard/products/${id}/status`);
  assert.ok(String((await sql`select body from email_outbox where recipient=${makerEmail}`)[0].body).includes(reason));
  await updateOwnProduct(id,makerId,{...base,status:'pending'});
  assert.equal(Number((await sql`select count(*)::int as count from notifications where user_id=${adminId}::uuid`)[0].count),2);
  const results=await Promise.all([reviewSubmission(id,'approve','Looks ready to launch.',adminId),reviewSubmission(id,'reject','This concurrent rejection should not win.',adminId)]);
  assert.equal(results.filter(Boolean).length,1);
  const finalStatus=(await sql`select status from products where id=${id}::uuid`)[0].status;
  assert.equal(Number((await sql`select count(*)::int as count from launches where product_id=${id}::uuid`)[0].count),finalStatus==='approved'?1:0);
  assert.equal(Number((await sql`select count(*)::int as count from notifications where user_id=${makerId}::uuid`)[0].count),2);
  assert.equal(Number((await sql`select count(*)::int as count from email_outbox where recipient=${makerEmail}`)[0].count),2);
  const rejectedId=await createSubmission({...base,name:base.name+' rejection',status:'pending'});
  assert.equal(await reviewSubmission(rejectedId,'reject','The product website is inaccessible.',adminId),true);
  assert.equal((await sql`select status from products where id=${rejectedId}::uuid`)[0].status,'rejected');
  console.log('PASS: reasons persist in maker notifications and email; resubmission alerts admins; concurrent reviews commit once; rejection stays private.');

  // Only the email-provider endpoint is stubbed. Database queries remain real.
  const originalFetch=globalThis.fetch;
  const keys=new Set<string>();
  let mode: 'success'|'rate-limit'|'invalid-key'='rate-limit';
  globalThis.fetch=(async(input,init)=>{
    if(String(input)!=='https://api.resend.com/emails')return originalFetch(input,init);
    const key=new Headers(init?.headers).get('Idempotency-Key')!;
    if(mode==='rate-limit')return new Response('',{status:429,headers:{'retry-after':'60'}});
    if(mode==='invalid-key')return new Response('',{status:403});
    assert.ok(!keys.has(key),'Concurrent workers sent a duplicate message.');
    keys.add(key);
    return Response.json({id:crypto.randomUUID()});
  }) as typeof fetch;
  process.env.RESEND_API_KEY='test-only-key';process.env.EMAIL_FROM='Test <test@example.com>';
  try {
    assert.equal((await dispatchReviewEmails(1)).failed,1);
    const delayed=(await sql`select status,attempts,next_attempt_at,now() as current from email_outbox where attempts=1`)[0];
    assert.equal(delayed.status,'pending');
    assert.ok(new Date(String(delayed.next_attempt_at)).getTime()>new Date(String(delayed.current)).getTime());
    mode='invalid-key';
    assert.equal((await dispatchReviewEmails(1)).failed,1);
    assert.equal(Number((await sql`select count(*)::int as count from email_outbox where status='failed'`)[0].count),1);
    mode='success';
    await sql`update email_outbox set next_attempt_at=now() where status='pending'`;
    await Promise.all([dispatchReviewEmails(10),dispatchReviewEmails(10)]);
    assert.equal(Number((await sql`select count(*)::int as count from email_outbox where status='sent'`)[0].count),keys.size);
    assert.equal(Number((await sql`select count(*)::int as count from email_outbox where status='pending'`)[0].count),0);
    console.log('PASS: real outbox leases prevent concurrent duplicates; transient failures back off; permanent errors stop; provider accepted messages are recorded. No real emails were sent.');
  } finally {globalThis.fetch=originalFetch;}
}
main().catch(error=>{console.error(error instanceof Error ? error.message : 'Review integration failed');if(error instanceof Error && error.cause)console.error(String(error.cause).replace(/postgres(?:ql)?:\/\/\S+/g,'[redacted]'));process.exitCode=1;});
