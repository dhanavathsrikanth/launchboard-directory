import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowLeft, ArrowUpRight, Inbox, type LucideIcon } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';

const statusPresentation: Record<string, { label: string; className: string }> = {
  pending: { label: 'Awaiting review', className: 'border-amber-200 bg-amber-50 text-amber-800' },
  approved: { label: 'Published', className: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  changes_requested: { label: 'Changes requested', className: 'border-blue-200 bg-blue-50 text-blue-700' },
  rejected: { label: 'Rejected', className: 'border-red-200 bg-red-50 text-red-700' },
  draft: { label: 'Draft', className: 'bg-slate-50 text-slate-600' },
};
export function StatusBadge({ status }: { status: string }) {
  const value = statusPresentation[status] ?? { label: status, className: 'bg-slate-50 text-slate-600' };
  return <Badge variant="outline" className={`gap-1.5 rounded-md px-2 py-1 text-[11px] ${value.className}`}><span className="size-1.5 rounded-full bg-current" />{value.label}</Badge>;
}
export function AdminHeading({ title, description, eyebrow, action, back }: { title: string; description: string; eyebrow?: string; action?: ReactNode; back?: string }) {
  return <header className="admin-page-heading flex flex-wrap items-end justify-between gap-5"><div className="min-w-0">{back && <Button variant="ghost" size="sm" className="-ml-3 mb-3 text-muted-foreground" asChild><Link href={back}><ArrowLeft />Back to submissions</Link></Button>}{eyebrow && <p className="admin-section-label mb-2">{eyebrow}</p>}<h1 className="text-foreground">{title}</h1><p className="admin-page-description mt-2 max-w-2xl">{description}</p></div>{action}</header>;
}
export function AdminEmpty({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <Empty className="min-h-64"><EmptyHeader><EmptyMedia variant="icon"><Inbox /></EmptyMedia><EmptyTitle>{title}</EmptyTitle><EmptyDescription>{description}</EmptyDescription></EmptyHeader>{action}</Empty>;
}
export function ProductIdentity({ name, tagline, logo, small = false }: { name: string; tagline?: string | null; logo?: string | null; small?: boolean }) {
  return <div className="flex min-w-0 items-center gap-3"><Avatar className={`${small ? 'size-10' : 'size-12'} shrink-0 rounded-md border border-border bg-white`}><AvatarImage src={logo ?? undefined} alt="" className="object-contain p-1"/><AvatarFallback className="rounded-md bg-slate-50 text-sm font-medium text-slate-500">{name.slice(0, 1)}</AvatarFallback></Avatar><div className="min-w-0"><p className="truncate text-sm font-medium text-slate-900">{name}</p>{tagline && <p className="mt-1 truncate text-xs font-normal text-muted-foreground">{tagline}</p>}</div></div>;
}
export function AdminStat({ label, value, description, icon: Icon, href, tone = 'neutral' }: { label: string; value: number; description: string; icon: LucideIcon; href?: string; tone?: 'neutral' | 'amber' | 'green' | 'blue' | 'red' }) {
  const content = <Card className={`admin-stat h-full gap-0 py-0 ${href ? 'transition-colors hover:border-slate-300' : ''}`}><CardContent className="p-5"><div className="flex items-center justify-between gap-3"><span className="text-xs text-muted-foreground">{label}</span><span className={`admin-tone-${tone} grid size-8 place-items-center rounded-md border`}><Icon className="size-4"/></span></div><div className="mt-3 flex items-end justify-between"><span className="text-[28px] font-semibold leading-none tracking-[-1px] tabular-nums">{value.toLocaleString()}</span>{href && <ArrowUpRight className="size-3.5 text-muted-foreground"/>}</div><p className="mt-3 text-[11px] text-muted-foreground">{description}</p></CardContent></Card>;
  return href ? <Link href={href} className="rounded-md outline-offset-4">{content}</Link> : content;
}
export function AdminSectionHeading({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4"><div><h2 className="text-sm font-medium">{title}</h2><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p></div>{action}</div>;
}
export function AdminAccessCard() {
  return <div className="mx-auto max-w-lg px-5 py-24"><Card><CardContent className="space-y-4"><Badge variant="secondary">Restricted workspace</Badge><h1 className="text-xl font-semibold">Admin access required</h1><p className="text-sm leading-relaxed text-muted-foreground">Your account does not have permission to review submissions. Ask the site owner to grant admin access.</p><Button asChild><Link href="/dashboard">Return to your dashboard</Link></Button></CardContent></Card></div>;
}
