'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { sql } from '@/lib/db';
import { signedIn } from '@/lib/directory-data';
import { requireAdmin } from '@/lib/admin-data';
import { directories } from '@/lib/resources';
import {
  isRequestStatus,
  isSubmissionStatus,
  parseBulkDeliverables,
  validHttpUrl,
} from '@/lib/fulfillment';
import { enqueueMakerEvent, scheduleWebhookDispatch } from '@/lib/webhook-outbox';

export type FulfillmentActionState = { error?: string; success?: string } | null;

export async function seedDiyChecklist(formData: FormData): Promise<void> {
  const user = await signedIn('/dashboard/directory-submissions');
  const productId = String(formData.get('productId') ?? '');
  if (!z.uuid().safeParse(productId).success) return;

  const owned = await sql`select id from products where id = ${productId}::uuid and maker_id = ${user.id}::uuid limit 1`;
  if (!owned[0]) return;

  const existing = await sql`
    select directory_slug
    from directory_submissions
    where user_id = ${user.id}::uuid
      and product_id = ${productId}::uuid
      and request_id is null
      and directory_slug is not null
  `;
  const have = new Set(existing.map((r) => String(r.directory_slug)));

  const toInsert = directories.filter((d) => !have.has(d.slug));
  if (toInsert.length) {
    const slugs = toInsert.map((d) => d.slug);
    const names = toInsert.map((d) => d.name);
    const urls = toInsert.map((d) => d.url);
    const drs = toInsert.map((d) => d.dr);
    await sql`
      insert into directory_submissions (
        user_id, product_id, directory_slug, directory_name, directory_url, reference_dr, status
      )
      select
        ${user.id}::uuid,
        ${productId}::uuid,
        s, n, u, dr,
        'queued'
      from unnest(${slugs}::text[], ${names}::text[], ${urls}::text[], ${drs}::int[]) as t(s, n, u, dr)
    `;
  }

  revalidatePath('/dashboard/directory-submissions');
}

export async function addDiyDeliverable(
  _prev: FulfillmentActionState,
  formData: FormData,
): Promise<FulfillmentActionState> {
  const user = await signedIn('/dashboard/directory-submissions');
  const productId = String(formData.get('productId') ?? '');
  const name = String(formData.get('directoryName') ?? '').trim().slice(0, 100);
  const dirUrl = validHttpUrl(String(formData.get('directoryUrl') ?? ''));
  const liveUrlRaw = String(formData.get('liveUrl') ?? '').trim();
  const liveUrl = liveUrlRaw ? validHttpUrl(liveUrlRaw) : null;
  const rawStatus = String(formData.get('status') ?? 'queued');
  const status = isSubmissionStatus(rawStatus) ? rawStatus : 'queued';

  if (!z.uuid().safeParse(productId).success) return { error: 'Choose one of your products.' };
  if (name.length < 2) return { error: 'Enter the directory name.' };
  if (!dirUrl) return { error: 'Enter a valid directory URL starting with https://.' };
  if (liveUrlRaw && !liveUrl) return { error: 'Enter a valid live listing URL starting with https://.' };

  const owned = await sql`select id from products where id = ${productId}::uuid and maker_id = ${user.id}::uuid limit 1`;
  if (!owned[0]) return { error: 'Product not found.' };

  await sql`
    insert into directory_submissions (
      user_id, product_id, directory_name, directory_url, status, live_url,
      submitted_at
    )
    values (
      ${user.id}::uuid,
      ${productId}::uuid,
      ${name},
      ${dirUrl},
      ${status},
      ${liveUrl},
      ${status === 'submitted' || status === 'live' ? new Date().toISOString() : null}
    )
  `;

  revalidatePath('/dashboard/directory-submissions');
  return { success: `Added ${name} to your submission tracker.` };
}

export async function updateDiyDeliverable(formData: FormData): Promise<void> {
  const user = await signedIn('/dashboard/directory-submissions');
  const id = String(formData.get('id') ?? '');
  if (!z.uuid().safeParse(id).success) return;

  const rawStatus = String(formData.get('status') ?? 'queued');
  const status = isSubmissionStatus(rawStatus) ? rawStatus : 'queued';
  const liveRaw = String(formData.get('liveUrl') ?? '').trim();
  const liveUrl = liveRaw ? validHttpUrl(liveRaw) : null;
  if (liveRaw && !liveUrl) return;
  const note = String(formData.get('note') ?? '').trim().slice(0, 400);

  await sql`
    update directory_submissions
    set
      status = ${status},
      live_url = ${liveUrl},
      note = ${note},
      submitted_at = coalesce(submitted_at, case when ${status} in ('submitted', 'live') then now() else null end),
      updated_at = now()
    where id = ${id}::uuid
      and user_id = ${user.id}::uuid
      and request_id is null
  `;

  revalidatePath('/dashboard/directory-submissions');
}

export async function deleteDiyDeliverable(formData: FormData): Promise<void> {
  const user = await signedIn('/dashboard/directory-submissions');
  const id = String(formData.get('id') ?? '');
  if (!z.uuid().safeParse(id).success) return;

  await sql`
    delete from directory_submissions
    where id = ${id}::uuid
      and user_id = ${user.id}::uuid
      and request_id is null
  `;
  revalidatePath('/dashboard/directory-submissions');
}

export async function adminUpdateRequest(
  _prev: FulfillmentActionState,
  formData: FormData,
): Promise<FulfillmentActionState> {
  const requestId = String(formData.get('requestId') ?? '');
  await requireAdmin(`/admin/requests/${requestId}`);
  if (!z.uuid().safeParse(requestId).success) return { error: 'Invalid request.' };

  const status = String(formData.get('status') ?? 'requested');
  if (!isRequestStatus(status)) return { error: 'Choose a valid status.' };
  const targetCount = Math.max(0, Math.min(1000, Math.floor(Number(formData.get('targetCount') ?? 0) || 0)));
  const adminSummary = String(formData.get('adminSummary') ?? '').trim().slice(0, 2000);

  const updated = await sql`
    update service_requests
    set status = ${status}, target_count = ${targetCount}, admin_summary = ${adminSummary}
    where id = ${requestId}::uuid
    returning user_id, service
  `;
  if (!updated[0]) return { error: 'Request not found.' };

  if (status === 'in_progress' || status === 'completed') {
    await sql`
      insert into notifications (user_id, message, href)
      values (
        ${String(updated[0].user_id)}::uuid,
        ${status === 'completed'
          ? 'Your directory distribution campaign is completed. View verified links in your workspace.'
          : 'Your directory distribution request is now in progress.'},
        ${'/dashboard/directory-submissions?request=' + requestId}
      )
    `;
  }

  revalidatePath('/admin/requests');
  revalidatePath(`/admin/requests/${requestId}`);
  revalidatePath('/dashboard/directory-submissions');
  return { success: 'Request updated.' };
}

export async function adminImportDeliverables(
  _prev: FulfillmentActionState,
  formData: FormData,
): Promise<FulfillmentActionState> {
  const requestId = String(formData.get('requestId') ?? '');
  await requireAdmin(`/admin/requests/${requestId}`);
  if (!z.uuid().safeParse(requestId).success) return { error: 'Invalid request.' };

  const reqRows = await sql`
    select id, user_id, product_id
    from service_requests
    where id = ${requestId}::uuid
    limit 1
  `;
  const req = reqRows[0];
  if (!req) return { error: 'Request not found.' };

  const parsed = parseBulkDeliverables(String(formData.get('bulkLines') ?? ''));
  if (!parsed.length) {
    return { error: 'Add at least one valid line formatted as: Directory Name, https://directory.url, status, https://live-url' };
  }

  const names = parsed.map((p) => p.directoryName);
  const urls = parsed.map((p) => p.directoryUrl);
  const statuses = parsed.map((p) => p.status);
  const liveUrls = parsed.map((p) => p.liveUrl ?? '');

  await sql`
    insert into directory_submissions (
      user_id, request_id, product_id, directory_name, directory_url, status, live_url, submitted_at
    )
    select
      ${String(req.user_id)}::uuid,
      ${requestId}::uuid,
      ${req.product_id ? String(req.product_id) : null}::uuid,
      n, u, st, nullif(lu, ''),
      case when st in ('submitted', 'live') then now() else null end
    from unnest(${names}::text[], ${urls}::text[], ${statuses}::text[], ${liveUrls}::text[]) as t(n, u, st, lu)
  `;

  const liveCount = parsed.filter((p) => p.status === 'live').length;
  if (liveCount > 0) {
    const dest = `/dashboard/directory-submissions?request=${requestId}`;
    await Promise.all([
      sql`
        insert into notifications (user_id, message, href)
        values (
          ${String(req.user_id)}::uuid,
          ${`${liveCount} new directory ${liveCount === 1 ? 'listing is' : 'listings are'} live for your campaign.`},
          ${dest}
        )
      `,
      enqueueMakerEvent({
        userId: String(req.user_id),
        event: 'deliverable.live',
        payload: {
          requestId,
          directoryName: parsed.find((p) => p.status === 'live')?.directoryName ?? `${liveCount} directories`,
          liveUrl: parsed.find((p) => p.status === 'live' && p.liveUrl)?.liveUrl ?? '',
          liveCount,
          url: dest,
        },
      }),
    ]);
    scheduleWebhookDispatch();
  }

  revalidatePath(`/admin/requests/${requestId}`);
  revalidatePath('/dashboard/directory-submissions');
  return { success: `Imported ${parsed.length} deliverable${parsed.length === 1 ? '' : 's'}.` };
}

export async function adminUpdateDeliverable(formData: FormData): Promise<void> {
  const id = String(formData.get('id') ?? '');
  const requestId = String(formData.get('requestId') ?? '');
  await requireAdmin(`/admin/requests/${requestId}`);
  if (!z.uuid().safeParse(id).success) return;

  const rawStatus = String(formData.get('status') ?? 'queued');
  const status = isSubmissionStatus(rawStatus) ? rawStatus : 'queued';
  const liveRaw = String(formData.get('liveUrl') ?? '').trim();
  const liveUrl = liveRaw ? validHttpUrl(liveRaw) : null;
  if (liveRaw && !liveUrl) return;
  const note = String(formData.get('note') ?? '').trim().slice(0, 400);

  const rows = await sql`
    update directory_submissions
    set
      status = ${status},
      live_url = ${liveUrl},
      note = ${note},
      submitted_at = coalesce(submitted_at, case when ${status} in ('submitted', 'live') then now() else null end),
      updated_at = now()
    where id = ${id}::uuid
    returning user_id::text as user_id, directory_name, live_url
  `;

  if (status === 'live' && rows[0]) {
    const dest = requestId
      ? `/dashboard/directory-submissions?request=${requestId}#deliverables`
      : '/dashboard/directory-submissions';
    await enqueueMakerEvent({
      userId: String(rows[0].user_id),
      event: 'deliverable.live',
      dedupKey: `deliverable.live:${id}`,
      payload: {
        deliverableId: id,
        directoryName: String(rows[0].directory_name),
        liveUrl: rows[0].live_url ? String(rows[0].live_url) : '',
        url: dest,
      },
    });
    scheduleWebhookDispatch();
  }

  if (requestId) revalidatePath(`/admin/requests/${requestId}`);
  revalidatePath('/dashboard/directory-submissions');
}
