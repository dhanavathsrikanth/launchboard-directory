import {sql} from './db';
import {inspectBacklink} from './backlinks';
import {SITE} from './site';
import {requiresLaunchBadge} from './launch-badge-policy';

/** Only the new submission flow requires a badge; existing listings keep their terms. */
export async function verifyLaunchBadge(productId:string,reviewRevision=false){
 const rows=await sql`select p.slug,case when ${reviewRevision}::boolean then coalesce(d.data->'pendingRevision'->>'website',p.website) else p.website end as website,d.data,exists(select 1 from launches where product_id=p.id and premium) as premium
 from products p join product_details d on d.product_id=p.id where p.id=${productId}::uuid`;
 const product=rows[0];
 if(!product||!requiresLaunchBadge(product.data as Record<string,unknown>,Boolean(product.premium)))return;
 try{
  const {safeFetch}=await import('./safe-fetch');
  const page=await safeFetch(String(product.website),0,{timeout:8000,maxBytes:5_000_000});
  if(page.status<200||page.status>=300||!inspectBacklink(page.body,page.url,SITE.url+'/products/'+product.slug,String(page.headers['x-robots-tag']??'')).followed)
   throw new Error('Free launches require a website badge or followed link to the product page. Add it from the launch status page, publish it on the product website, then try approval again.');
  await sql`update product_details set data=data||jsonb_build_object('badgeValid',true,'badgeCheckedAt',now()::text,'badgeVerifiedAt',now()::text,'badgeWebsite',${String(product.website)}::text) where product_id=${productId}::uuid`;
 }catch(error){
  await sql`update product_details set data=data||jsonb_build_object('badgeValid',false,'badgeCheckedAt',now()::text,'badgeVerifiedAt',null,'badgeWebsite',${String(product.website)}::text) where product_id=${productId}::uuid`;
  throw error;
 }
}
