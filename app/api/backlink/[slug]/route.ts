import {getProductBySlug} from '@/lib/db/queries';
import {safeFetch} from '@/lib/safe-fetch';
import {absoluteUrl} from '@/lib/seo';
import {inspectBacklink} from '@/lib/backlinks';
import {getCurrentUser} from '@/lib/auth/session';
import {sql} from '@/lib/db';
const recent=new Map<string,number>();
export async function POST(request:Request,{params}:{params:Promise<{slug:string}>}){
 const origin=request.headers.get('origin');if(origin&&origin!==new URL(request.url).origin)return Response.json({error:'Use the checker on this listing page.'},{status:403});
 const {slug}=await params;let product:{website:string}|null=await getProductBySlug(slug);
 if(!product){const user=await getCurrentUser();if(user){const own=await sql`select website from products where slug=${slug} and maker_id=${user.id}::uuid`;if(own[0])product={website:String(own[0].website)};}}
 if(!product)return Response.json({error:'Listing not found.'},{status:404});
 const now=Date.now();for(const [key,at] of recent)if(now-at>60_000)recent.delete(key);
 if(recent.has(slug))return Response.json({error:'Wait a minute before checking this website again.'},{status:429});
 if(recent.size>=1000)return Response.json({error:'The checker is busy. Try again shortly.'},{status:429});recent.set(slug,now);
 try{
  const page=await safeFetch(product.website,0,{timeout:8000,maxBytes:5_000_000});
  if(page.status<200||page.status>=300)throw new Error(`The website returned HTTP ${page.status}. Try again after it is accessible.`);
  if(!String(page.headers['content-type']??'').includes('text/html'))throw new Error('The website did not return an HTML page.');
  const result=inspectBacklink(page.body,page.url,absoluteUrl('/products/'+slug),String(page.headers['x-robots-tag']??''));
  await sql`update product_details d set data=data||jsonb_build_object('badgeValid',${result.followed}::boolean,'badgeCheckedAt',now()::text,'badgeVerifiedAt',case when ${result.followed}::boolean then now()::text else null end,'badgeWebsite',${product.website}::text)
    from products p where p.id=d.product_id and p.slug=${slug} and d.data->>'submissionFlow'='scrolllaunch-v1'`;
  return Response.json({...result,checkedUrl:page.url,checkedAt:new Date().toISOString()},{headers:{'cache-control':'no-store'}});
 }catch(error){return Response.json({error:error instanceof Error?error.message:'The website could not be checked.'},{status:422});}
}
