import '../lib/env';
import assert from 'node:assert/strict';
import {sql} from '../lib/db';
import {updateOwnProduct,approveProduct} from '../lib/db/writes';
const name='Launchboard flow verification 20261022';
async function main(){
const rows=await sql`select id,maker_id,status from products where name=${name} and status='draft'`;
assert.equal(rows.length,1,'Expected the disposable draft created during the browser check.');
const id=String(rows[0].id),maker=String(rows[0].maker_id);
try{
 const categories=await sql`select id from categories order by name limit 1`;
 const input={name,tagline:'A disposable listing used to verify the directory flow.',description:'Temporary integration verification.',website:'https://example.com',logoUrl:'',pricingType:'free' as const,categoryIds:[String(categories[0].id)],extra:{tags:['verification'],tech:['TypeScript'],platforms:['Web']},status:'pending' as const};
 assert.equal(await updateOwnProduct(id,crypto.randomUUID(),input),false,'Another maker must not be allowed to edit this product.');
 assert.equal(await updateOwnProduct(id,maker,input),true);
 const saved=await sql`select p.status,d.data,(select count(*)::int from product_categories pc where pc.product_id=p.id) as categories from products p join product_details d on d.product_id=p.id where p.id=${id}`;
 assert.equal(saved[0].status,'pending');assert.equal(saved[0].categories,1);assert.deepEqual((saved[0].data as {tech:string[]}).tech,['TypeScript']);
 await approveProduct(id);
 const live=await sql`select p.status,count(l.id)::int as launches from products p left join launches l on l.product_id=p.id where p.id=${id} group by p.id`;
 assert.equal(live[0].status,'approved');assert.equal(live[0].launches,1);
 console.log('PASS: draft, ownership, atomic edit, category/metadata persistence, and moderation.');
}finally{
 await sql`delete from products where id=${id} and name=${name} and maker_id=${maker}`;
 console.log('Removed the disposable verification listing.');
}
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
