import { NextRequest, NextResponse } from 'next/server';
import { enqueueNewsletterBroadcast, getCuratedDigest, buildNewsletterHtml } from '@/lib/newsletter';
import { getCurrentUser, isAdmin } from '@/lib/auth/session';
import { hasValidInternalBearer } from '@/lib/internal-auth';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

async function isAuthorized(request: NextRequest): Promise<boolean> {
  if (hasValidInternalBearer(request, ['CRON_SECRET', 'REVIEW_EMAIL_JOB_SECRET'])) {
    return true;
  }
  const user = await getCurrentUser();
  return Boolean(user && isAdmin(user));
}

export async function POST(request: NextRequest) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const frequency = body.frequency === 'daily' ? 'daily' : 'weekly';
    const testEmail =
      typeof body.testEmail === 'string' && body.testEmail.includes('@') ? body.testEmail.trim() : undefined;

    const result = await enqueueNewsletterBroadcast(frequency, testEmail);
    if (result.error) {
      return NextResponse.json({ ok: false, error: result.error }, { status: 500 });
    }
    return NextResponse.json({ ok: true, enqueued: result.enqueued, frequency });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const frequency = searchParams.get('frequency') === 'daily' ? 'daily' : 'weekly';

  // Vercel Cron triggers GET with ?dispatch=1 and Authorization: Bearer $CRON_SECRET.
  if (searchParams.get('dispatch') === '1') {
    if (!(await isAuthorized(request))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const result = await enqueueNewsletterBroadcast(frequency);
    if (result.error) {
      return NextResponse.json({ ok: false, error: result.error }, { status: 500 });
    }
    return NextResponse.json({ ok: true, enqueued: result.enqueued, frequency });
  }

  const format = searchParams.get('format') || 'json';
  const digest = await getCuratedDigest(frequency);

  if (format === 'html') {
    const html = buildNewsletterHtml(digest, 'preview@launchboard.dev');
    return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }

  return NextResponse.json(digest);
}
