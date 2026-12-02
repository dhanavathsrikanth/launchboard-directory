import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import { requireAdmin, getAdminSubmissions } from '@/lib/admin-data';
import { adminFilters, adminHref } from '@/lib/admin-view';
import { AdminHeading } from '@/components/admin/AdminUI';
import { AdminFilters } from '@/components/admin/AdminFilters';
import { SubmissionsTable } from '@/components/admin/SubmissionsTable';
import { DecisionNotice } from '@/components/admin/DecisionNotice';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Pagination, PaginationContent, PaginationItem } from '@/components/ui/pagination';

export const dynamic='force-dynamic';
export const metadata={title:'Product submissions'};
export default async function ProductsPage({searchParams}:{searchParams:Promise<Record<string,string>>}){
  await requireAdmin('/admin/products');
  const query=await searchParams;
  const {status,sort,search,page}=adminFilters(query);
  const {rows,counts,total}=await getAdminSubmissions(status,search,page,sort);
  const pages=Math.max(1,Math.ceil(total/20));
  if(page>pages)redirect(adminHref({status,q:search,sort,page:pages}));
  return <><AdminHeading title="Submissions" description="Review new products, follow up on requested changes, and browse past decisions." action={<Button variant="outline" size="sm" asChild><Link href="/products" target="_blank">Public directory<ExternalLink/></Link></Button>}/><DecisionNotice result={query.result}/><Card className="gap-0 overflow-hidden rounded-md py-0"><AdminFilters status={status} sort={sort} search={search} counts={counts}><SubmissionsTable rows={rows} filtered={Boolean(search)||status!=='pending'}/></AdminFilters><div className="flex flex-wrap items-center justify-between gap-4 border-t border-border px-5 py-4"><p className="text-xs text-muted-foreground">{total?`Showing ${(page-1)*20+1}–${Math.min(page*20,total)} of ${total} products`:'No matching products'}</p><Pagination className="mx-0 w-auto"><PaginationContent><PaginationItem>{page>1?<Button size="sm" variant="outline" asChild><Link href={adminHref({status,q:search,sort,page:page-1})}><ChevronLeft/>Previous</Link></Button>:<Button size="sm" variant="outline" disabled><ChevronLeft/>Previous</Button>}</PaginationItem><PaginationItem><span className="px-3 text-xs text-muted-foreground">Page {page} of {pages}</span></PaginationItem><PaginationItem>{page<pages?<Button size="sm" variant="outline" asChild><Link href={adminHref({status,q:search,sort,page:page+1})}>Next<ChevronRight/></Link></Button>:<Button size="sm" variant="outline" disabled>Next<ChevronRight/></Button>}</PaginationItem></PaginationContent></Pagination></div></Card></>;
}
