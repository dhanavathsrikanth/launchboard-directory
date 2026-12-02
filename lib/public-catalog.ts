import {getPublicProduct} from './public-products';
import {listProducts,type BoardProduct} from './db/queries';
import {sql} from './db';
import {productFacts} from './product-facts';
export async function publicFactsForRows(rows:BoardProduct[]){
 if(!rows.length)return [];
 const details=await sql`select p.id,p.description,p.maker_name,p.maker_id,p.created_at,p.updated_at,coalesce((select min(created_at) from launches where product_id=p.id),p.created_at) as published_at,coalesce(d.data,'{}'::jsonb)-'pendingRevision'-'moderation' as extra from products p left join product_details d on d.product_id=p.id where p.id=any(${rows.map(r=>r.id)}::uuid[]) and p.status='approved'`;
 return rows.flatMap(row=>{const d=details.find(d=>d.id===row.id);return d?[productFacts({...row,description:d.description?String(d.description):null,makerName:d.maker_name?String(d.maker_name):null,makerId:d.maker_id?String(d.maker_id):null,createdAt:new Date(String(d.created_at)),publishedAt:new Date(String(d.published_at)),updatedAt:new Date(String(d.updated_at))},d.extra as Record<string,unknown>)]:[];});
}
export async function publicCatalog({q,category,limit=50,offset=0}:{q?:string;category?:string;limit?:number;offset?:number}={}){
 const rows=await listProducts({q,category,limit:limit+1,offset});const hasMore=rows.length>limit;
 return {products:await publicFactsForRows(rows.slice(0,limit)),hasMore,nextOffset:hasMore?offset+limit:null};
}
export {getPublicProduct};
