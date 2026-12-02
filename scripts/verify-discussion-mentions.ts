import assert from 'node:assert/strict';
import { readFile, writeFile, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { discussionRecipients } from '../lib/discussion-mentions';

const statePath=join(tmpdir(),'launchboard-discussion-mentions-qa.json');
const productId='800e792a-faf1-4f11-8289-5b39df89a247';
type State={makerId:string;slug:string;oldUsername:string|null;hadProfile:boolean;handle:string;hiddenId:string;hiddenHandle:string;actorId:string;postIds:string[]};
async function main(){
  const preview=(await readFile('.env.discussion-preview.local','utf8')).trim().replace(/^DATABASE_URL=/,'');
  assert.equal(new URL(preview).hostname,'ep-delicate-thunder-b4g8fe0r-pooler.c-6.us-east-2.aws.neon.tech','This script only operates on the isolated discussion preview.');
  process.env.DATABASE_URL=preview;
  const {sql}=await import('../lib/db');
  const mode=process.argv[2];
  if(mode==='setup'){
    try{await readFile(statePath);throw new Error('QA fixture exists; clean it before creating another.');}catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;}
    const [product]=await sql`select maker_id,slug from products where id=${productId} and status='approved'`;
    const rows=await sql`select username from maker_profiles where user_id=${product.maker_id}`;
    const suffix=crypto.randomUUID().slice(0,6);
    const state:State={makerId:String(product.maker_id),slug:String(product.slug),oldUsername:rows[0]?.username?String(rows[0].username):null,hadProfile:Boolean(rows.length),handle:'qa-maker-'+suffix,hiddenId:crypto.randomUUID(),hiddenHandle:'qa-hidden-'+suffix,actorId:crypto.randomUUID(),postIds:[crypto.randomUUID(),crypto.randomUUID()]};
    await writeFile(statePath,JSON.stringify(state));
    await sql`insert into maker_profiles(user_id,username) values(${state.makerId},${state.handle}) on conflict(user_id) do update set username=excluded.username`;
    await sql`insert into maker_profiles(user_id,username) values(${state.hiddenId},${state.hiddenHandle})`;
    console.log('Temporary preview handle: @'+state.handle);return;
  }
  const state=JSON.parse(await readFile(statePath,'utf8')) as State;
  if(mode==='verify'){
    const {resolveDiscussionPeople,searchDiscussionPeople}=await import('../lib/discussion-people');
    const {discussionPublicationQueries}=await import('../lib/discussion-write');
    const people=await resolveDiscussionPeople([state.handle,state.hiddenHandle,'nonexistent-qa-maker']);
    assert.deepEqual(people.map(person=>person.username),[state.handle]);
    const search=await searchDiscussionPeople(productId,'qa-');
    assert.ok(search.some(person=>person.username===state.handle));
    assert.ok(!search.some(person=>person.username===state.hiddenHandle));
    assert.deepEqual(Object.keys(search[0]).sort(),['name','username']);
    const publication={id:state.postIds[0],productId,parentId:null,body:`QA mention verification: @${state.handle} thanks for sharing the product.`,actorId:state.actorId,actorName:'QA mention verification',slug:state.slug,attachments:[],recipients:discussionRecipients(state.actorId,[state.makerId,state.makerId,state.actorId]),mentionedIds:[state.makerId]};
    const href='/products/'+state.slug+'#post-'+state.postIds[0];
    let rolledBack=false;
    try {
      await sql.transaction([
        ...discussionPublicationQueries(publication),
        sql`select 1 / case when count(*)=1 and bool_and(message like '%mentioned you%') then 1 else 0 end from notifications where href=${href}`,
        ...discussionPublicationQueries({...publication,id:state.postIds[1]}),
        sql`select 1 / case when count(*)=0 then 1 else 0 end from comments where id=${state.postIds[1]}`,
        sql`select cast('ROLLBACK_MENTION_QA' as int)`,
      ]);
    }catch(error){
      assert.match((error as Error).message,/ROLLBACK_MENTION_QA/,'Only the deliberate final rollback should fail.');rolledBack=true;
    }
    assert.ok(rolledBack);
    const remaining=await sql`select (select count(*)::int from comments where id=any(${state.postIds}::uuid[])) as posts,
      (select count(*)::int from notifications where href=${href}) as notices`;
    assert.equal(remaining[0].posts,0);assert.equal(remaining[0].notices,0);
    const response=await fetch(`http://localhost:3002/api/discussion/people?productId=${productId}&q=qa`);
    assert.equal(response.status,401,'Anonymous callers cannot enumerate mention suggestions.');
    console.log('PASS: public handle search, private-profile exclusion, notification deduplication and cooldown inside a rolled-back transaction, no persisted test posts or notifications, anonymous search protection.');return;
  }
  assert.equal(mode,'cleanup');
  for(const id of state.postIds){await sql`delete from notifications where href=${'/products/'+state.slug+'#post-'+id}`;await sql`delete from comments where id=${id} and user_id=${state.actorId}`;}
  if(state.hadProfile)await sql`update maker_profiles set username=${state.oldUsername} where user_id=${state.makerId} and username=${state.handle}`;
  else await sql`delete from maker_profiles where user_id=${state.makerId} and username=${state.handle}`;
  await sql`delete from maker_profiles where user_id=${state.hiddenId} and username=${state.hiddenHandle}`;
  await unlink(statePath);console.log('Temporary mention fixtures removed; original profile restored.');
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
