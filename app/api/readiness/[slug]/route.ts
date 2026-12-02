import { NextResponse } from 'next/server';
import { getCurrentUser, isAdmin } from '@/lib/auth/session';
import { sql } from '@/lib/db';
import { getSubmissionVersion } from '@/lib/product-revisions';
import { getProfile } from '@/lib/directory-data';
import { profileCompletion } from '@/lib/workspace-view';
import { runOnsiteAeoAudit } from '@/lib/readiness-onsite';
import {
  readinessInputFromProductRow,
  scoreProductReadiness,
} from '@/lib/readiness-score';
import { saveReadinessAudit } from '@/lib/agent-telemetry-db';

const recent = new Map<string, number>();

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: 'Use the AEO checker inside your workspace.' }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in to check your website.' }, { status: 401 });
  }

  const { slug } = await params;
  const rows = await sql`
    select id, maker_id
    from products
    where slug = ${slug}
    limit 1
  `;
  const row = rows[0];
  if (!row || (String(row.maker_id) !== user.id && !isAdmin(user))) {
    return NextResponse.json({ error: 'Listing not found.' }, { status: 404 });
  }

  const productId = String(row.id);
  const now = Date.now();
  for (const [key, at] of recent) {
    if (now - at > 60_000) recent.delete(key);
  }
  if (recent.has(productId)) {
    return NextResponse.json(
      { error: 'Wait a minute before checking this website again.' },
      { status: 429 },
    );
  }
  if (recent.size >= 1000) {
    return NextResponse.json(
      { error: 'The checker is busy. Try again shortly.' },
      { status: 429 },
    );
  }
  recent.set(productId, now);

  try {
    const submission = await getSubmissionVersion(productId, false);
    if (!submission) {
      return NextResponse.json({ error: 'Listing not found.' }, { status: 404 });
    }

    const { product, extra, categories } = submission;
    const makerId = product.makerId ? String(product.makerId) : user.id;
    const [profile, reviewRows] = await Promise.all([
      getProfile(makerId),
      sql`select count(*)::int as count from reviews where product_id = ${productId}::uuid and status = 'visible'`,
    ]);
    const completion = profileCompletion(profile.data, profile.username);
    const reviewCount = Number(reviewRows[0]?.count ?? 0);

    const onsite = await runOnsiteAeoAudit(product.website);
    const input = readinessInputFromProductRow(
      { ...product, reviewCount },
      extra,
      categories.length,
      completion.percent,
    );
    const report = scoreProductReadiness(input, onsite);

    await saveReadinessAudit(productId, report, onsite);

    return NextResponse.json(
      { report, onsite },
      { headers: { 'cache-control': 'no-store' } },
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not inspect this website.' },
      { status: 422 },
    );
  }
}
