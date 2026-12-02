import Link from 'next/link';
import {getSubmissionVersion} from '@/lib/product-revisions';
import { notFound, redirect } from 'next/navigation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth/session';
import { getProductById } from '@/lib/db/queries';
import { getExtra } from '@/lib/directory-data';
import { getSubmissionCategories } from '@/lib/admin-data';
import { launchStatusCopy, readModeration } from '@/lib/moderation';
import { SubmissionProgress } from '@/components/SubmissionProgress';
import { SubmissionDetails } from '@/components/SubmissionDetails';
import styles from '@/components/LaunchWorkflow.module.css';
import {ListingBadge} from '@/components/ListingBadge';
import { ReadinessInspector } from '@/components/workspace/ReadinessInspector';
import { LaunchKit } from '@/components/workspace/LaunchKit';
import { getProductBySlug } from '@/lib/db/queries';
import { hasLaunchStarted } from '@/lib/launch-policy';
import { buildLaunchKit } from '@/lib/launch-kit';
import { getProfile } from '@/lib/directory-data';
import { profileCompletion } from '@/lib/workspace-view';
import { getReadinessAudit } from '@/lib/agent-telemetry-db';
import { productFacts, productMarkdown } from '@/lib/product-facts';
import { readinessInputFromFacts, scoreProductReadiness, synthesizeAiPreview } from '@/lib/readiness-score';
import { generateJsonLdSnippet, generateLlmsSnippet, generateRobotsSnippet } from '@/lib/readiness-fixes';
import {SITE} from '@/lib/site';
import {sql} from '@/lib/db';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Launch status', robots: { index: false, follow: false } };

export default async function SubmissionStatus({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/auth/sign-in?next=${encodeURIComponent(`/dashboard/products/${id}/status`)}`);
  if (!z.uuid().safeParse(id).success) notFound();
  const submission = await getSubmissionVersion(id);
  if (!submission || submission.product.makerId !== user.id) notFound();
  const {product,extra,categories}=submission;
  const query=await searchParams;
  const copy = launchStatusCopy(product.status,String(extra.launchWeek??''));
  const review = readModeration(extra.moderation);
  const needsBadge=extra.submissionFlow==='scrolllaunch-v1'&&!(await sql`select exists(select 1 from launches where product_id=${id}::uuid and premium) as premium`)[0]?.premium;
  const [profile, audit, reviewRows, publicDetail] = await Promise.all([
    getProfile(user.id),
    getReadinessAudit(id),
    sql`select count(*)::int as count from reviews where product_id = ${id}::uuid and status = 'visible'`,
    product.status === 'approved' ? getProductBySlug(product.slug) : Promise.resolve(null),
  ]);
  const completion = profileCompletion(profile.data, profile.username);
  const reviewCount = Number(reviewRows[0]?.count ?? 0);
  const facts = productFacts(
    {
      id: product.id,
      launchId: null,
      slug: product.slug,
      name: product.name,
      tagline: product.tagline,
      description: product.description,
      logoUrl: product.logoUrl ?? '',
      website: product.website,
      pricingType: product.pricingType,
      categories,
      categorySlugs: [],
      upvotes: 0,
      reviewCount,
      reviewRatingAvg: 0,
      premiumListing: !needsBadge,
      hasVoted: false,
      launchWeek: String(extra.launchWeek ?? ''),
      rank: 0,
      makerId: product.makerId,
      makerName: product.makerName,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
      publishedAt: product.createdAt,
    },
    extra,
  );
  const readinessReport = scoreProductReadiness(
    readinessInputFromFacts(facts, extra, { makerProfilePercent: completion.percent }),
    audit?.onsite ?? null,
  );
  const aiPreview = synthesizeAiPreview(facts);
  const markdownTwin = productMarkdown(facts);
  const mcpPayloadJson = JSON.stringify(facts, null, 2);
  const llmsSnippet = generateLlmsSnippet(facts);
  const jsonLdSnippet = generateJsonLdSnippet(facts);
  const robotsSnippet = generateRobotsSnippet();
  const launchWeek = publicDetail?.launchWeek || String(extra.launchWeek ?? '');
  const proofSummary = {
    rank: publicDetail?.rank ?? 0,
    finalized: Boolean(publicDetail?.rankFinalized),
    launchWeek,
    hasLaunched: publicDetail ? hasLaunchStarted(launchWeek) : false,
    readinessScore: readinessReport.totalScore,
  };
  const launchKit = buildLaunchKit(
    {
      ...facts,
      upvotes: publicDetail?.upvotes ?? 0,
      reviews: publicDetail?.reviewCount ?? reviewCount,
      rating: publicDetail?.reviewCount ? Number(publicDetail.reviewRatingAvg.toFixed(2)) : null,
    },
    proofSummary,
  );
  return <div className={styles.workflow}>
    <nav className={styles.breadcrumb} aria-label="Breadcrumb"><Link href="/dashboard/products">My products</Link><span>/</span><span>Launch status</span></nav>
    {(query.submitted || query.updated) && <p role="status" className={styles.success}>{query.updated ? 'Your updated listing was saved and sent for review.' : 'Launch submitted successfully. Your details and images are saved.'}</p>}
    <section className={styles.card}>{submission.hasRevision&&<p className={styles.success}>Your approved listing is still live. This status applies to your proposed update.</p>}<span className={styles.badge}>{copy.label}</span><h1>{copy.title}</h1><p className={styles.copy}>{copy.description}</p><h2>{product.name}</h2>

      <div className={styles.actions}>{(product.status === 'approved'||submission.hasRevision) && <Link href={`/products/${product.slug}`} className="button-primary">View live listing ↗</Link>}<Link href={`/dashboard/products/${id}/edit`} className="button-secondary">{product.status === 'rejected' || product.status === 'changes_requested' ? 'Make changes and resubmit' : product.status === 'draft' ? 'Continue draft' : 'Edit listing'}</Link><Link href="/dashboard/notifications" className="button-secondary">Notifications</Link></div>
    </section>
    {needsBadge&&<ListingBadge name={product.name} slug={product.slug} website={product.website} origin={SITE.url} required reviewCount={reviewCount} readinessScore={readinessReport.totalScore}/>}
    <LaunchKit
      slug={product.slug}
      productName={product.name}
      isApproved={product.status === 'approved' || submission.hasRevision}
      proof={proofSummary}
      kit={launchKit}
    />
    <ReadinessInspector
      productId={product.id}
      slug={product.slug}
      productName={product.name}
      website={product.website}
      initialReport={readinessReport}
      initialOnsite={audit?.onsite ?? null}
      aiPreview={aiPreview}
      markdownTwin={markdownTwin}
      mcpPayloadJson={mcpPayloadJson}
      llmsSnippet={llmsSnippet}
      jsonLdSnippet={jsonLdSnippet}
      robotsSnippet={robotsSnippet}
    />
    <SubmissionProgress status={product.status} createdAt={product.createdAt} review={review} />
    {review && review.reason && <section className={styles.card}><h2>{product.status === 'rejected' ? 'Reason for rejection' : product.status === 'changes_requested' ? 'What to change' : review.decision !== 'approve' ? 'Previous reviewer feedback' : 'Reviewer note'}</h2><p className={styles.copy}>{review.reason}</p><p className={styles.help}>Reviewed {new Date(review.reviewedAt).toLocaleString('en-US', { timeZone: 'UTC' })} UTC</p></section>}
    <details className={styles.disclosure}><summary>View submitted listing and images</summary><SubmissionDetails product={product} extra={extra} categories={categories} /></details>
    <div className={styles.actions}><Link href="/dashboard/products">← All my products</Link><Link href="/dashboard/products/new">Submit another launch →</Link></div>
  </div>;
}
