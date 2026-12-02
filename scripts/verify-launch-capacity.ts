import '../lib/env';
import assert from 'node:assert/strict';
import {sql} from '../lib/db';
import {reviewSubmission,reviewSubmissionStatement} from '../lib/db/writes';
import {getLaunchWeekOptions,launchCapacityLock} from '../lib/db/launch-capacity';
import {validLaunchWeek} from '../lib/launch-policy';

async function main(){
 const options=await getLaunchWeekOptions();
 const chosen=[...options].reverse().find(w=>w.remaining===25);
 assert.ok(chosen,'An unused future week is required for rollback-only capacity tests.');
 const week=validLaunchWeek(chosen.key)!;
 const prefix='capacity-rollback-'+crypto.randomUUID();
 const fixtures=Array.from({length:28},(_,i)=>({id:crypto.randomUUID(),slug:`${prefix}-${i}`,name:`Capacity rollback fixture ${i}`,status:i<24?'approved':'pending'}));
 const first=fixtures[24].id,second=fixtures[25].id,premium=fixtures[26].id,revision=fixtures[0].id;
 const unverified=fixtures[27].id;
 const reviewer=crypto.randomUUID();
 const queries=[launchCapacityLock(),
  sql`insert into products(id,slug,name,tagline,website,status)
    select id::uuid,slug,name,'Rollback-only capacity verification','https://example.com',status::product_status
    from jsonb_to_recordset(${JSON.stringify(fixtures)}::jsonb) as f(id text,slug text,name text,status text)`,
  sql`insert into product_details(product_id,data) select id,jsonb_build_object('launchWeek',${chosen.key}::text) from products where slug like ${prefix+'-%'}`,
  sql`insert into launches(product_id,year,week) select id,${week.year},${week.week} from products where slug like ${prefix+'-%'} and status='approved'`,
  // Trusted, pre-existing premium status; no maker form field can set it.
  sql`insert into launches(product_id,year,week,premium) values(${premium}::uuid,${week.year},${week.week},true)`,
  sql`update product_details set data=data||'{"premium":true,"billing":{"paid":true}}'::jsonb where product_id=${second}::uuid`,
  reviewSubmissionStatement(first,'approve','',reviewer,chosen.key),
  reviewSubmissionStatement(second,'approve','',reviewer,chosen.key),
  reviewSubmissionStatement(premium,'approve','',reviewer,chosen.key),
  sql`update product_details set data=data||jsonb_build_object('pendingRevision',jsonb_build_object(
    'status','pending','updatedAt','test-version','name','Approved revision','tagline','A useful updated tagline',
    'description','Approved edit','website','https://example.com','logoUrl','','pricingType','free','extra','{}'::jsonb)) where product_id=${revision}::uuid`,
  reviewSubmissionStatement(revision,'approve','',reviewer,chosen.key,'test-version'),
  sql`update product_details set data=data||'{"submissionFlow":"scrolllaunch-v1","badgeValid":true,"badgeWebsite":"https://wrong.example.com"}'::jsonb where product_id=${unverified}::uuid`,
  reviewSubmissionStatement(unverified,'approve','',reviewer,chosen.key),
  // Deliberately fail with a result-dependent message, rolling back every fixture.
  sql`select ((case
    when (select count(*) from products where id=any(${[first,second,premium,revision]}::uuid[]) and status='approved')<>4 then 'CAPACITY_ASSERT_APPROVAL_STATUS'
    when (select count(*) from launches l join products p on p.id=l.product_id where l.year=${week.year} and l.week=${week.week} and not l.premium and p.status='approved')<>25 then 'CAPACITY_ASSERT_FREE_LIMIT'
    when not exists(select 1 from launches where product_id=${first}::uuid and year=${week.year} and week=${week.week}) then 'CAPACITY_ASSERT_LAST_SLOT'
    when exists(select 1 from launches where product_id=${second}::uuid and year=${week.year} and week=${week.week}) or not exists(select 1 from launches where product_id=${second}::uuid) then 'CAPACITY_ASSERT_ROLLOVER'
    when not exists(select 1 from launches where product_id=${premium}::uuid and year=${week.year} and week=${week.week} and premium) then 'CAPACITY_ASSERT_PREMIUM'
    when (select count(*) from launches where product_id=${revision}::uuid)<>1 or not exists(select 1 from products where id=${revision}::uuid and name='Approved revision') then 'CAPACITY_ASSERT_APPROVED_EDIT'
    when not exists(select 1 from product_details d join launches l on l.product_id=d.product_id where d.product_id=${second}::uuid and d.data->>'launchWeek'=l.year::text||'-W'||lpad(l.week::text,2,'0')) then 'CAPACITY_ASSERT_SAVED_ASSIGNMENT'
    when exists(select 1 from launches where product_id=${unverified}::uuid) or not exists(select 1 from products where id=${unverified}::uuid and status='pending') then 'CAPACITY_ASSERT_BADGE_GATE'
    else 'CAPACITY_TEST_PASSED_ROLLBACK' end)||(select count(*)::text from products where slug like ${prefix+'-%'}))::int`,
 ];
 try{await sql.transaction(queries,{isolationLevel:'ReadCommitted'});throw new Error('Expected rollback');}
 catch(error){assert.match((error as Error).message,/CAPACITY_TEST_PASSED_ROLLBACK/);}
 assert.equal((await sql`select id from products where slug like ${prefix+'-%'}`).length,0,'Fixtures must roll back.');
 assert.equal(await reviewSubmission(crypto.randomUUID(),'approve','',reviewer),false);
 console.log('PASS: last free slot, full-week rollover, trusted Premium bypass, approved edits, badge gate, no-op approval and complete fixture rollback.');
}
main().catch(error=>{console.error((error as Error).message);process.exitCode=1;});
