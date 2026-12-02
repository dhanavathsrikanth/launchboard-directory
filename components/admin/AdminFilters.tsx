'use client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ADMIN_STATUSES, adminHref, type AdminStatus, type AdminSort } from '@/lib/admin-view';

export function AdminFilters({ status, sort, search, counts, children }: { status: AdminStatus; sort: AdminSort; search: string; counts: Record<string, number>; children: React.ReactNode }) {
  const router = useRouter();
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  return <Tabs value={status} onValueChange={value => router.push(adminHref({status:value,q:search,sort}))} className="gap-0"><div className="overflow-x-auto overflow-y-hidden border-b border-border px-5 pt-3 pb-1"><TabsList variant="line" className="h-12 min-w-max gap-5 bg-transparent">{ADMIN_STATUSES.map(([value,label])=><TabsTrigger key={value} value={value} className="gap-2 px-0 text-xs">{label}<span className="rounded bg-slate-100 px-1.5 py-0.5 tabular-nums text-[10px] text-slate-500">{value==='all'?total:counts[value]??0}</span></TabsTrigger>)}</TabsList></div><form method="get" action="/admin/products" className="flex flex-wrap items-center gap-3 border-b border-border p-5"><input type="hidden" name="status" value={status}/><div className="relative min-w-48 flex-1 sm:max-w-sm"><Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-slate-400"/><Input key={search} name="q" defaultValue={search} maxLength={100} placeholder="Search by product or maker…" aria-label="Search by product or maker" className="h-9 bg-white pl-9 shadow-none"/></div><Select name="sort" defaultValue={sort} key={sort}><SelectTrigger aria-label="Sort submissions" className="h-9 w-44 bg-white text-xs shadow-none"><SlidersHorizontal className="size-3.5"/><SelectValue/></SelectTrigger><SelectContent><SelectItem value="oldest">Oldest first</SelectItem><SelectItem value="newest">Newest first</SelectItem><SelectItem value="name">Product name A–Z</SelectItem></SelectContent></Select><Button type="submit" variant="outline" size="sm">Apply filters</Button>{search && <Button variant="ghost" size="sm" asChild><Link href={adminHref({status,sort})}><X/>Clear</Link></Button>}</form><TabsContent value={status} className="m-0">{children}</TabsContent></Tabs>;
}
