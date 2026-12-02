import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { requireAdmin } from '@/lib/admin-data';
import { adminDate } from '@/lib/admin-view';
import { sql } from '@/lib/db';
import { AdminEmpty, AdminHeading, AdminSectionHeading, StatusBadge } from '@/components/admin/AdminUI';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Directory requests' };

export default async function AdminRequestsPage() {
  await requireAdmin('/admin/requests');

  const rows = await sql`
    select
      sr.id,
      sr.service,
      sr.website,
      sr.status,
      sr.target_count,
      sr.created_at,
      p.name as product_name,
      (select count(*)::int from directory_submissions ds where ds.request_id = sr.id) as total_items,
      (select count(*)::int from directory_submissions ds where ds.request_id = sr.id and ds.status = 'live') as live_items
    from service_requests sr
    left join products p on p.id = sr.product_id
    order by sr.created_at desc
    limit 100
  `;

  return (
    <>
      <AdminHeading
        eyebrow="Distribution fulfillment"
        title="Directory & placement requests"
        description="Review scope, import submitted directories, and verify live backlinks for makers."
        back="/admin"
      />

      <Card className="gap-0 overflow-hidden py-0">
        <AdminSectionHeading
          title="All requests"
          description={`${rows.length} request${rows.length === 1 ? '' : 's'} recorded`}
        />
        {rows.length ? (
          <div className="admin-record-table">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-5">Service &amp; website</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Deliverables</TableHead>
                  <TableHead>Requested</TableHead>
                  <TableHead className="pr-5">
                    <span className="sr-only">Open request</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={String(r.id)}>
                    <TableCell className="pl-5">
                      <p className="text-xs font-medium capitalize">
                        {String(r.service).replaceAll('-', ' ')}
                        {r.product_name ? ` · ${String(r.product_name)}` : ''}
                      </p>
                      <p className="mt-0.5 max-w-xs truncate text-[11px] text-muted-foreground">
                        {String(r.website)}
                      </p>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={String(r.status)} />
                    </TableCell>
                    <TableCell className="text-xs tabular-nums">
                      {Number(r.live_items)} / {Math.max(Number(r.total_items), Number(r.target_count))} live
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {adminDate(String(r.created_at))}
                    </TableCell>
                    <TableCell className="pr-5">
                      <Button variant="ghost" size="icon-sm" asChild>
                        <Link href={`/admin/requests/${r.id}`} aria-label="Manage request">
                          <ArrowUpRight className="size-4" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <AdminEmpty
            title="No placement requests yet"
            description="Requests submitted from /dashboard/directory-submissions or /pricing will appear here."
          />
        )}
      </Card>
    </>
  );
}
