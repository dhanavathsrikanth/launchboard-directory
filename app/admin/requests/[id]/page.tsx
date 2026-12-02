import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { requireAdmin } from '@/lib/admin-data';
import { adminDate } from '@/lib/admin-view';
import { sql } from '@/lib/db';
import { AdminHeading, AdminSectionHeading, StatusBadge } from '@/components/admin/AdminUI';
import {
  AdminBulkImportForm,
  AdminDeliverablesTable,
  AdminRequestControlForm,
} from '@/components/admin/AdminRequestsClient';
import { Card, CardContent } from '@/components/ui/card';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Fulfill directory request' };

export default async function AdminRequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireAdmin(`/admin/requests/${id}`);
  if (!z.uuid().safeParse(id).success) notFound();

  const reqRows = await sql`
    select sr.*, p.name as product_name, p.slug as product_slug
    from service_requests sr
    left join products p on p.id = sr.product_id
    where sr.id = ${id}::uuid
    limit 1
  `;
  const req = reqRows[0];
  if (!req) notFound();

  const deliverables = await sql`
    select *
    from directory_submissions
    where request_id = ${id}::uuid
    order by created_at asc
  `;

  const formatted = deliverables.map((d) => ({
    id: String(d.id),
    requestId: d.request_id ? String(d.request_id) : null,
    productId: d.product_id ? String(d.product_id) : null,
    directorySlug: d.directory_slug ? String(d.directory_slug) : null,
    directoryName: String(d.directory_name),
    directoryUrl: String(d.directory_url),
    referenceDr: d.reference_dr !== null ? Number(d.reference_dr) : null,
    status: String(d.status),
    liveUrl: d.live_url ? String(d.live_url) : null,
    linkFound: d.link_found === null ? null : Boolean(d.link_found),
    linkFollowed: d.link_followed === null ? null : Boolean(d.link_followed),
    verifiedAt: d.verified_at ? new Date(String(d.verified_at)).toISOString() : null,
    note: String(d.note ?? ''),
  }));

  return (
    <>
      <AdminHeading
        eyebrow="Placement fulfillment"
        title={String(req.service).replaceAll('-', ' ')}
        description={`${String(req.website)} · Requested ${adminDate(String(req.created_at))}`}
        back="/admin/requests"
        action={<StatusBadge status={String(req.status)} />}
      />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <Card className="gap-0 py-0">
            <AdminSectionHeading title="Request notes" description="Details supplied by the maker." />
            <CardContent className="space-y-2 p-5 text-xs">
              <p>
                <strong>Website:</strong>{' '}
                <a href={String(req.website)} target="_blank" rel="noopener noreferrer" className="underline">
                  {String(req.website)}
                </a>
              </p>
              {req.product_name && (
                <p>
                  <strong>Linked product:</strong>{' '}
                  <Link href={`/admin/products/${req.product_id}`} className="underline">
                    {String(req.product_name)}
                  </Link>
                </p>
              )}
              <p className="whitespace-pre-wrap text-muted-foreground">
                {String(req.note || 'No additional notes provided.')}
              </p>
            </CardContent>
          </Card>

          <Card className="gap-0 py-0">
            <AdminSectionHeading title="Bulk import deliverables" description="Add target directories and live links." />
            <CardContent className="p-5">
              <AdminBulkImportForm requestId={id} />
            </CardContent>
          </Card>

          <Card className="gap-0 overflow-hidden py-0">
            <AdminSectionHeading
              title="Deliverables"
              description={`${formatted.length} tracked director${formatted.length === 1 ? 'y' : 'ies'}`}
            />
            <AdminDeliverablesTable requestId={id} rows={formatted} />
          </Card>
        </div>

        <aside className="space-y-5 xl:sticky xl:top-24">
          <Card className="gap-0 py-0">
            <AdminSectionHeading title="Campaign status" description="Visible to the maker in their workspace." />
            <CardContent className="p-5">
              <AdminRequestControlForm
                requestId={id}
                status={String(req.status)}
                targetCount={Number(req.target_count ?? 0)}
                adminSummary={String(req.admin_summary ?? '')}
              />
            </CardContent>
          </Card>
        </aside>
      </div>
    </>
  );
}
