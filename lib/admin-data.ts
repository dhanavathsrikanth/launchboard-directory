import 'server-only';
import { sql } from '@/lib/db';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser, isAdmin } from '@/lib/auth/session';
import type { AdminStatus, AdminSort } from './admin-view';

export type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'changes_requested';
export type AdminProduct = { id: string; name: string; tagline: string; logo_url: string | null; maker_name: string | null; website: string; status: ReviewStatus; updated_at: string; created_at: string };
export async function requireAdmin(next = '/admin') {
  const user = await getCurrentUser();
  if (!user) redirect(`/auth/sign-in?next=${encodeURIComponent(next)}`);
  if (!isAdmin(user)) redirect('/dashboard?notice=admin-access-required');
  return user;
}

// This private projection includes proposed revisions; public catalog queries still read approved products.
const adminProjection=`select p.id,p.slug,p.maker_name,p.created_at,
 coalesce(r.value->>'name',p.name) as name,coalesce(r.value->>'tagline',p.tagline) as tagline,
 coalesce(r.value->>'logoUrl',p.logo_url) as logo_url,coalesce(r.value->>'website',p.website) as website,
 coalesce(r.value->>'status',p.status::text) as status,coalesce((r.value->>'updatedAt')::timestamptz,p.updated_at) as updated_at
 from products p left join product_details d on d.product_id=p.id
 left join lateral(select d.data->'pendingRevision' as value where p.status='approved' and d.data->'pendingRevision'->>'status' in ('pending','changes_requested','rejected')) r on true`;
export const getAdminSummary=cache(async()=>{
 const [counts,oldest,recent]=await Promise.all([
  sql.query(`with listings as (${adminProjection}) select status,count(*)::int as count from listings where status!='draft' group by status`),
  sql.query(`with listings as (${adminProjection}) select * from listings where status='pending' order by updated_at,id limit 1`),
  sql.query(`with listings as (${adminProjection}) select * from listings where status in ('approved','rejected','changes_requested') order by updated_at desc,id limit 5`),
 ]);
 const byStatus=Object.fromEntries(counts.map(r=>[String(r.status),Number(r.count)]));
 return {counts:byStatus,total:Object.values(byStatus).reduce((a,b)=>a+b,0),oldest:oldest[0]??null,recent};
});
export async function getAdminSubmissions(status:AdminStatus,search:string,page:number,sort:AdminSort='oldest'){
 const term='%'+search.slice(0,100)+'%';
 const where=`status!='draft' and ($1='all' or status=$1) and (name ilike $2 or coalesce(maker_name,'') ilike $2)`;
 const [rows,counts,matching]=await Promise.all([
  sql.query(`with listings as (${adminProjection}) select * from listings where ${where} order by case when $3='name' then lower(name) end asc,case when $3='oldest' then updated_at end asc,updated_at desc,id limit 20 offset $4`,[status,term,sort,(page-1)*20]),
  sql.query(`with listings as (${adminProjection}) select status,count(*)::int as count from listings where status!='draft' group by status`),
  sql.query(`with listings as (${adminProjection}) select count(*)::int as count from listings where ${where}`,[status,term]),
 ]);
 return {rows:rows as AdminProduct[],counts:Object.fromEntries(counts.map(r=>[String(r.status),Number(r.count)])),total:Number(matching[0]?.count??0)};
}

export async function getSubmissionCategories(productId: string): Promise<string[]> {
  const rows = await sql`select c.name from categories c join product_categories pc on pc.category_id=c.id where pc.product_id=${productId} order by c.name`;
  return rows.map(row => String(row.name));
}
