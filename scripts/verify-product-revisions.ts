import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
async function main(){
 const local=readFileSync('.env.local','utf8');const test=readFileSync('.env.review-test.local','utf8');
 const url=/^REVIEW_TEST_DATABASE_URL=(.+)$/m.exec(test)?.[1]?.trim();assert.ok(url);
 const prod=/^DATABASE_URL=(.+)$/m.exec(local)?.[1]?.trim();assert.notEqual(new URL(url).hostname.replace('-pooler',''),new URL(prod!).hostname.replace('-pooler',''));
 process.env.DATABASE_URL=url;process.env.NEXT_PUBLIC_SITE_URL='https://seo-test.example.com';delete process.env.EMAIL_FROM;delete process.env.RESEND_API_KEY;
 const {sql}=await import('../lib/db');const {createSubmission,reviewSubmission,updateOwnProduct}=await import('../lib/db/writes');const {getProductBySlug}=await import('../lib/db/queries');
 const maker=crypto.randomUUID(),admin=crypto.randomUUID(),token=crypto.randomUUID();let id='';
 await sql`insert into neon_auth."user"(id,name,email,"emailVerified",role) values(${maker}::uuid,'SEO revision maker',${'maker-'+token+'@example.com'},true,null),(${admin}::uuid,'SEO revision admin',${'admin-'+token+'@example.com'},true,'admin')`;
 try{
 const categories=(await sql`select id from categories order by name limit 2`).map(c=>String(c.id));assert.equal(categories.length,2);
 const original={name:'SEO revision '+token,tagline:'A stable, approved listing for revision integration checks.',description:'Original public product description with enough concrete detail for an approved catalog listing.',website:'https://example.com/original',logoUrl:'',pricingType:'free' as const,categoryIds:[categories[0]],makerId:maker,makerName:'SEO test maker',extra:{audience:['Original audience'],platforms:['Web']}};
 id=await createSubmission({...original,status:'pending'});assert.equal(await reviewSubmission(id,'approve','',admin),true);
 const record=(await sql`select * from products where id=${id}::uuid`)[0];const slug=String(record.slug);const launchCount=Number((await sql`select count(*)::int as n from launches where product_id=${id}::uuid`)[0].n);
 const update={...original,name:'Updated SEO product '+token,website:'https://example.com/revised',description:'Updated product description which must remain private until this revision receives approval.',categoryIds:[categories[1]],pricingType:'paid' as const,status:'pending' as const,extra:{audience:['Private revised audience'],startingPrice:12,currency:'USD'}};
 assert.equal(await updateOwnProduct(id,crypto.randomUUID(),update),false);
 assert.equal(await updateOwnProduct(id,maker,update),true);
 const stillLive=await getProductBySlug(slug);assert.equal(stillLive?.website,original.website);assert.equal(stillLive?.name,original.name);
 const details=(await sql`select data from product_details where product_id=${id}::uuid`)[0].data;assert.equal(details.pendingRevision.name,update.name);assert.deepEqual(details.audience,['Original audience']);
 assert.equal(await reviewSubmission(id,'approve','',admin,'2000-01-01T00:00:00.000Z'),false,'Stale reviewer must not publish a newer revision');
 assert.equal(await reviewSubmission(id,'request_changes','Please clarify the new pricing details.',admin),true);assert.equal((await getProductBySlug(slug))?.name,original.name);
 assert.equal(await updateOwnProduct(id,maker,update),true);
 const decisions=await Promise.all([reviewSubmission(id,'approve','',admin),reviewSubmission(id,'approve','',admin)]);assert.equal(decisions.filter(Boolean).length,1,'Concurrent reviewers must publish only once');
 const live=await getProductBySlug(slug);assert.equal(live?.name,update.name);assert.equal(live?.website,update.website);assert.equal(live?.pricingType,'paid');
 const published=(await sql`select data from product_details where product_id=${id}::uuid`)[0].data;assert.equal(published.pendingRevision,null);assert.deepEqual(published.audience,['Private revised audience']);
 assert.deepEqual((await sql`select category_id from product_categories where product_id=${id}::uuid`).map(c=>String(c.category_id)),[categories[1]]);
 assert.equal(Number((await sql`select count(*)::int as n from launches where product_id=${id}::uuid`)[0].n),launchCount,'Editing must not create a new launch');
 assert.equal(await updateOwnProduct(id,maker,{...update,status:'draft'}),true);assert.equal((await getProductBySlug(slug))?.name,update.name);assert.equal(await reviewSubmission(id,'approve','',admin),false,'Draft revision must not be reviewable');
 console.log('PASS: published continuity, private revision isolation, unauthorized edits, feedback, atomic concurrent approval, category replacement, stable launch history, and draft isolation.');
 }finally{if(id)await sql`delete from products where id=${id}::uuid`;await sql`delete from email_outbox where subject ilike ${'%'+token+'%'}`;await sql`delete from notifications where href=${'/admin/products/'+id}`;await sql`delete from neon_auth."user" where id::text=any(${[maker,admin]}::text[])`;}
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
