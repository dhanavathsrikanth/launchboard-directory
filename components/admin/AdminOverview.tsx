import Link from 'next/link';
import { after } from 'next/server';
import { redirect } from 'next/navigation';
import { ArrowRight, ArrowUpRight, Bell, CheckCircle2, ClipboardCheck, Clock3, Mail, MessageSquareText, XCircle } from 'lucide-react';
import { requireAdmin, getAdminSummary, getAdminSubmissions } from '@/lib/admin-data';
import { emailConfigured, reviewEmailCounts, safelyDispatchReviewEmails } from '@/lib/email-outbox';
import { adminDate, waitingTime } from '@/lib/admin-view';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AdminEmpty, AdminHeading, AdminSectionHeading, AdminStat, ProductIdentity, StatusBadge } from './AdminUI';
import { DecisionNotice } from './DecisionNotice';
import { SubmissionsTable } from './SubmissionsTable';

export default async function AdminOverview({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await requireAdmin('/admin');
  const query = await searchParams;
  if (query.status || query.q || query.page) redirect(`/admin/products?${new URLSearchParams(query).toString()}`);
  after(safelyDispatchReviewEmails);
  const [summary, queue, email] = await Promise.all([getAdminSummary(), getAdminSubmissions('pending', '', 1), reviewEmailCounts()]);
  const pending = summary.counts.pending ?? 0;
  const stats = [
    { label: 'Awaiting review', value: pending, icon: Clock3, status: 'pending', tone: 'amber' as const, description: 'Ready for an admin decision' },
    { label: 'Published products', value: summary.counts.approved ?? 0, icon: CheckCircle2, status: 'approved', tone: 'green' as const, description: 'Live in the public directory' },
    { label: 'Changes requested', value: summary.counts.changes_requested ?? 0, icon: MessageSquareText, status: 'changes_requested', tone: 'blue' as const, description: 'Waiting for maker updates' },
    { label: 'Rejected submissions', value: summary.counts.rejected ?? 0, icon: XCircle, status: 'rejected', tone: 'neutral' as const, description: 'Reviewed and kept private' },
  ];
  return <>
    <AdminHeading eyebrow="Your launch desk" title="Overview" description="Review new submissions, follow maker updates, and keep the directory moving." action={<Button size="sm" asChild><Link href="/admin/products">Manage submissions<ArrowRight/></Link></Button>}/>
    <DecisionNotice result={query.result}/>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(stat => <AdminStat key={stat.status} {...stat} href={`/admin/products?status=${stat.status}`}/>)}</div>
    <Card className="gap-0 overflow-hidden py-0"><CardContent className="flex flex-wrap items-center justify-between gap-5 p-5"><div className="flex items-start gap-3"><span className={`grid size-10 shrink-0 place-items-center rounded-md border ${pending ? 'admin-tone-amber' : 'admin-tone-green'}`}>{pending ? <ClipboardCheck className="size-5"/> : <CheckCircle2 className="size-5"/>}</span><div><h2 className="text-sm font-medium">{pending ? `${pending} ${pending === 1 ? 'product is' : 'products are'} ready for your review` : 'You’re all caught up'}</h2><p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{summary.oldest ? `Next up: ${summary.oldest.name} · ${waitingTime(String(summary.oldest.updated_at))}` : 'New submissions will appear here as makers send them in.'}</p></div></div><Button variant={pending ? 'default' : 'outline'} size="sm" asChild><Link href={summary.oldest ? `/admin/products/${summary.oldest.id}` : '/admin/products?status=approved'}>{pending ? 'Review next product' : 'Browse published products'}<ArrowRight/></Link></Button></CardContent></Card>
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_280px]">
      <div className="min-w-0 space-y-6">
        <Card className="gap-0 overflow-hidden py-0"><AdminSectionHeading title="Review queue" description="Oldest submissions first. Open a product to make a decision." action={<Badge variant="outline" className="rounded-md text-[11px]">{pending} waiting</Badge>}/><SubmissionsTable rows={queue.rows.slice(0, 5)}/></Card>
        <Card className="gap-0 overflow-hidden py-0"><AdminSectionHeading title="Recent decisions" description="The latest products reviewed by your team." action={<Button variant="ghost" size="sm" asChild><Link href="/admin/products?status=all">View all<ArrowRight/></Link></Button>}/>{summary.recent.length ? <div className="admin-record-table"><Table><TableHeader><TableRow><TableHead className="pl-5">Product</TableHead><TableHead>Decision</TableHead><TableHead>Reviewed</TableHead><TableHead className="pr-5"><span className="sr-only">Open submission</span></TableHead></TableRow></TableHeader><TableBody>{summary.recent.map(item => <TableRow key={String(item.id)}><TableCell className="max-w-64 pl-5"><ProductIdentity small name={String(item.name)} logo={item.logo_url ? String(item.logo_url) : null} tagline={String(item.maker_name || 'Unknown maker')}/></TableCell><TableCell><StatusBadge status={String(item.status)}/></TableCell><TableCell className="whitespace-nowrap text-xs text-muted-foreground">{adminDate(String(item.updated_at))}</TableCell><TableCell className="pr-5"><Button variant="ghost" size="icon-sm" className="rounded-full" asChild><Link href={`/admin/products/${item.id}`} aria-label={`View ${item.name}`}><ArrowUpRight className="size-4"/></Link></Button></TableCell></TableRow>)}</TableBody></Table></div> : <AdminEmpty title="Your first decision starts here" description="Review a product to see your team’s recent activity."/>}</Card>
      </div>
      <aside className="space-y-6">
        <Card className="gap-0 py-0"><AdminSectionHeading title="Directory snapshot" description={`${summary.total} submitted products`}/><CardContent className="space-y-4 p-5"><div className="flex h-2 overflow-hidden rounded-full bg-slate-100" aria-label="Product status distribution">{stats.map(stat => <span key={stat.status} title={`${stat.label}: ${stat.value}`} className={stat.status === 'approved' ? 'bg-emerald-500' : stat.status === 'pending' ? 'bg-amber-400' : stat.status === 'changes_requested' ? 'bg-blue-400' : 'bg-slate-400'} style={{ width: `${summary.total ? stat.value / summary.total * 100 : 0}%` }}/>)}</div><div className="space-y-3">{stats.map(stat => <Link key={stat.status} href={`/admin/products?status=${stat.status}`} className="flex items-center gap-2 text-xs hover:underline"><stat.icon className="size-3.5 text-muted-foreground"/><span className="flex-1 text-muted-foreground">{stat.label}</span><span className="tabular-nums font-medium">{stat.value}</span></Link>)}</div></CardContent></Card>
        <Card className="gap-4"><CardHeader><div className="mb-2 flex items-center justify-between"><span className="admin-tone-neutral grid size-8 place-items-center rounded-md border"><Mail className="size-4"/></span><Badge variant="outline" className="rounded-md text-[10px]">{emailConfigured() ? 'Sending enabled' : 'Awaiting setup'}</Badge></div><CardTitle>Review emails</CardTitle><CardDescription>{emailConfigured() ? 'Review decisions are queued for email delivery.' : 'In-app notifications are active. Emails stay queued until your sending domain is ready.'}</CardDescription></CardHeader><CardContent><dl className="mb-5 grid grid-cols-2 divide-x divide-border text-xs"><div><dd className="text-2xl font-semibold tracking-tight tabular-nums">{email.pending ?? 0}</dd><dt className="mt-1 text-muted-foreground">Queued</dt></div><div className="pl-5"><dd className="text-2xl font-semibold tracking-tight tabular-nums">{email.failed ?? 0}</dd><dt className="mt-1 text-muted-foreground">Failed</dt></div></dl><Button variant="outline" size="sm" className="w-full justify-between" asChild><Link href="/admin/email">View delivery log<ArrowRight/></Link></Button></CardContent></Card>
        <Button variant="ghost" size="sm" className="w-full justify-between text-muted-foreground" asChild><Link href="/admin/notifications"><span className="flex items-center gap-2"><Bell className="size-4"/>Open activity inbox</span><ArrowUpRight className="size-4"/></Link></Button>
      </aside>
    </div>
  </>;
}
