import { ArrowUpRight, Bell, CheckCheck, Inbox, MailOpen } from 'lucide-react';
import { requireAdmin } from '@/lib/admin-data';
import { sql } from '@/lib/db';
import { adminDate } from '@/lib/admin-view';
import { markAdminNotificationsRead, openAdminNotification } from '@/lib/actions/admin';
import { AdminEmpty, AdminHeading, AdminSectionHeading, AdminStat } from '@/components/admin/AdminUI';
import { AdminStatusTabs } from '@/components/admin/AdminStatusTabs';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin notifications' };
export default async function NotificationsPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await requireAdmin('/admin/notifications');
  const query = await searchParams;
  const filter = query.filter === 'unread' ? 'unread' : 'all';
  const [entries, totals] = await Promise.all([
    sql`select id,message,href,read,created_at from notifications where user_id=${user.id}::uuid and (${filter}!='unread' or read=false) order by created_at desc limit 100`,
    sql`select count(*)::int as total,count(*) filter(where read=false)::int as unread from notifications where user_id=${user.id}::uuid`,
  ]);
  const unread = Number(totals[0]?.unread ?? 0), total = Number(totals[0]?.total ?? 0);
  return <>
    <AdminHeading eyebrow="Workspace activity" title="Notifications" description="Keep up with new submissions and open each alert to review the details." action={<form action={markAdminNotificationsRead}><Button variant="outline" size="sm" disabled={!unread}><CheckCheck/>Mark all as read</Button></form>}/>
    <div className="grid gap-4 sm:grid-cols-3">
      <AdminStat label="Unread notifications" value={unread} description="Updates you haven’t opened yet" icon={Bell} tone="blue" href="/admin/notifications?filter=unread"/>
      <AdminStat label="Read notifications" value={total - unread} description="Activity you’ve already seen" icon={MailOpen}/>
      <AdminStat label="All notifications" value={total} description="Your workspace activity history" icon={Inbox} href="/admin/notifications"/>
    </div>
    <Card className="gap-0 overflow-hidden py-0">
      <AdminSectionHeading title="Activity inbox" description="Open a notification to mark it as read and go to its linked page."/>
      <AdminStatusTabs value={filter} basePath="/admin/notifications" items={[{ value: 'all', label: 'All notifications', count: total }, { value: 'unread', label: 'Unread', count: unread }]}>
        {entries.length ? <div className="admin-record-table"><Table><TableHeader><TableRow><TableHead className="pl-5">Notification</TableHead><TableHead>Status</TableHead><TableHead>Received</TableHead><TableHead className="pr-5 text-right">Action</TableHead></TableRow></TableHeader><TableBody>
          {entries.map(item => <TableRow key={String(item.id)} className={!item.read ? 'bg-blue-50/25' : undefined}>
            <TableCell className="w-full min-w-72 pl-5"><div className="flex items-start gap-3"><span className={`grid size-10 shrink-0 place-items-center rounded-md border ${item.read ? 'admin-tone-neutral' : 'admin-tone-blue'}`}><Bell className="size-4"/></span><div className="min-w-0"><p className={`max-w-xl whitespace-pre-wrap break-words text-sm leading-relaxed ${item.read ? 'text-slate-600' : 'font-medium'}`}>{String(item.message)}</p><p className="mt-1 text-xs text-muted-foreground">{String(item.href).startsWith('/admin/products/') ? 'Product submission' : 'Workspace activity'}</p></div></div></TableCell>
            <TableCell><Badge variant="outline" className={`gap-1.5 rounded-md text-[11px] ${item.read ? 'admin-tone-neutral' : 'admin-tone-blue'}`}><span className="size-1.5 rounded-full bg-current"/>{item.read ? 'Read' : 'Unread'}</Badge></TableCell>
            <TableCell className="whitespace-nowrap text-xs text-muted-foreground"><time dateTime={new Date(String(item.created_at)).toISOString()}>{adminDate(String(item.created_at))}</time></TableCell>
            <TableCell className="pr-5 text-right"><form action={openAdminNotification.bind(null, String(item.id))}><Button type="submit" variant="ghost" size="icon-sm" className="rounded-full" aria-label={`Open notification: ${String(item.message)}`}><ArrowUpRight className="size-4"/></Button></form></TableCell>
          </TableRow>)}
        </TableBody></Table></div> : <AdminEmpty title={filter === 'unread' ? 'You’re all caught up' : 'No notifications yet'} description={filter === 'unread' ? 'There are no unread notifications. New submissions will appear here.' : 'When a maker submits a product, you’ll receive a notification with a direct link to review it.'}/>}
      </AdminStatusTabs>
      <div className="border-t border-border px-5 py-4 text-xs text-muted-foreground">Showing {entries.length} of {filter === 'unread' ? unread : total} {filter === 'unread' ? 'unread notifications' : 'notifications'}{(filter === 'unread' ? unread : total) > 100 ? ' · Latest 100 shown' : ''}</div>
    </Card>
  </>;
}
