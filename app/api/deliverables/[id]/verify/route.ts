import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser, isAdmin } from '@/lib/auth/session';
import { sql } from '@/lib/db';
import { safeFetch } from '@/lib/safe-fetch';
import { inspectBacklink } from '@/lib/backlinks';
import { enqueueMakerEvent, scheduleWebhookDispatch } from '@/lib/webhook-outbox';

const recent = new Map<string, number>();

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: 'Use the verifier inside the workspace.' }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in to verify deliverable links.' }, { status: 401 });
  }

  const { id } = await params;
  if (!z.uuid().safeParse(id).success) {
    return NextResponse.json({ error: 'Deliverable not found.' }, { status: 404 });
  }

  const rows = await sql`
    select
      ds.id,
      ds.user_id,
      ds.request_id,
      ds.directory_name,
      ds.live_url,
      ds.status,
      coalesce(p.name, sr.website, 'Your product') as product_name,
      coalesce(p.website, sr.website) as target_website
    from directory_submissions ds
    left join products p on p.id = ds.product_id
    left join service_requests sr on sr.id = ds.request_id
    where ds.id = ${id}::uuid
    limit 1
  `;
  const row = rows[0];
  if (!row || (String(row.user_id) !== user.id && !isAdmin(user))) {
    return NextResponse.json({ error: 'Deliverable not found.' }, { status: 404 });
  }

  const liveUrl = String(row.live_url ?? '').trim();
  const targetWebsite = String(row.target_website ?? '').trim();
  if (!liveUrl) {
    return NextResponse.json({ error: 'Add a live listing URL before verifying.' }, { status: 422 });
  }
  if (!targetWebsite) {
    return NextResponse.json({ error: 'Associate a product or website to verify against.' }, { status: 422 });
  }

  const now = Date.now();
  for (const [k, at] of recent) {
    if (now - at > 60_000) recent.delete(k);
  }
  if (recent.has(id)) {
    return NextResponse.json({ error: 'Wait a minute before checking this URL again.' }, { status: 429 });
  }
  if (recent.size >= 1000) {
    return NextResponse.json({ error: 'The verifier is busy. Try again shortly.' }, { status: 429 });
  }
  recent.set(id, now);

  try {
    const page = await safeFetch(liveUrl, 0, { timeout: 8000, maxBytes: 5_000_000 });
    if ([403, 429, 503].includes(page.status)) {
      await sql`
        update directory_submissions
        set verified_at = now(), updated_at = now()
        where id = ${id}::uuid
      `;
      return NextResponse.json(
        {
          ok: false,
          blocked: true,
          status: page.status,
          error: `Directory blocked automated verification (HTTP ${page.status}). Confirm the link manually.`,
        },
        { status: 200, headers: { 'cache-control': 'no-store' } },
      );
    }

    if (page.status < 200 || page.status >= 300) {
      return NextResponse.json(
        { error: `The listing returned HTTP ${page.status}.` },
        { status: 422 },
      );
    }

    if (!String(page.headers['content-type'] ?? '').includes('text/html')) {
      return NextResponse.json(
        { error: 'The listing did not return an HTML page.' },
        { status: 422 },
      );
    }

    const result = inspectBacklink(
      page.body,
      page.url,
      targetWebsite,
      String(page.headers['x-robots-tag'] ?? ''),
    );

    await sql`
      update directory_submissions
      set
        link_found = ${result.found}::boolean,
        link_followed = ${result.followed}::boolean,
        verified_at = now(),
        status = case when status in ('queued', 'submitted') and ${result.found}::boolean then 'live' else status end,
        updated_at = now()
      where id = ${id}::uuid
    `;

    if (result.found) {
      await enqueueMakerEvent({
        userId: String(row.user_id),
        event: 'deliverable.live',
        dedupKey: `deliverable.live:${id}`,
        payload: {
          deliverableId: id,
          productName: String(row.product_name ?? 'Your product'),
          directoryName: String(row.directory_name),
          liveUrl: page.url,
          followed: result.followed,
          url: row.request_id
            ? `/dashboard/directory-submissions?request=${String(row.request_id)}#deliverables`
            : '/dashboard/directory-submissions#diy',
        },
      });
      scheduleWebhookDispatch();
    }

    return NextResponse.json(
      {
        ok: true,
        ...result,
        checkedUrl: page.url,
        verifiedAt: new Date().toISOString(),
      },
      { headers: { 'cache-control': 'no-store' } },
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'The listing could not be checked.' },
      { status: 422 },
    );
  }
}
