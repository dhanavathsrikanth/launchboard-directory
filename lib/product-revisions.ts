import { getProductById } from './db/queries';
import { sql } from './db';
import type { ProductRow } from './db/schema';
import type { PricingType } from './site';

type Revision = { name:string;tagline:string;description:string;website:string;logoUrl:string;pricingType:PricingType;categoryIds?:string[];extra?:Record<string,unknown>;status:ProductRow['status'];updatedAt:string;moderation?:unknown };
export function readRevision(value:unknown):Revision|null {
  if(!value||typeof value!=='object')return null;
  const r=value as Revision;
  return ['draft','pending','rejected','changes_requested'].includes(r.status)&&typeof r.name==='string'&&typeof r.website==='string'?r:null;
}
/** Private projection. Call only after authenticating the maker or an admin. */
export async function getSubmissionVersion(id:string, includeDraft=true) {
  const [published,details]=await Promise.all([getProductById(id),sql`select data from product_details where product_id=${id}::uuid`]);
  if(!published)return null;
  const data=(details[0]?.data??{}) as Record<string,unknown>;
  const r=published.status==='approved'?readRevision(data.pendingRevision):null;
  const revision=r&&(includeDraft||r.status!=='draft')?r:null;
  const product=revision?{...published,name:revision.name,tagline:revision.tagline,description:revision.description,website:revision.website,logoUrl:revision.logoUrl,pricingType:revision.pricingType,status:revision.status,updatedAt:new Date(revision.updatedAt)}:published;
  const {pendingRevision:_private,...extra}=data;
  const categoryIds=revision?.categoryIds;
  const categories=categoryIds?await sql`select id as category_id,name from categories where id=any(${categoryIds}::uuid[]) order by name`:await sql`select c.id as category_id,c.name from categories c join product_categories pc on pc.category_id=c.id where pc.product_id=${id}::uuid order by c.name`;
  return {product,published,hasRevision:Boolean(revision),extra:revision?{...extra,...revision.extra,moderation:revision.moderation??null}:extra,categories:categories.map(c=>String(c.name)),categoryIds:categories.map(c=>String(c.category_id))};
}
