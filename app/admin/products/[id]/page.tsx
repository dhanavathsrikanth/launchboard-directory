import Link from 'next/link';
import { getSubmissionVersion } from '@/lib/product-revisions';
import { getAdminSubmissions } from '@/lib/admin-data';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { ArrowRight, CheckCircle2, ExternalLink, MessageSquareText, ShieldCheck, XCircle } from 'lucide-react';
import { requireAdmin, getSubmissionCategories } from '@/lib/admin-data';
import { getProductById } from '@/lib/db/queries';
import { getExtra } from '@/lib/directory-data';
import { readModeration, launchStatusCopy } from '@/lib/moderation';
import { emailConfigured } from '@/lib/email-outbox';
import { adminDate, waitingTime } from '@/lib/admin-view';
import { sql } from '@/lib/db';
import { AdminHeading, AdminSectionHeading, StatusBadge } from '@/components/admin/AdminUI';
import { AdminSubmissionDetails } from '@/components/admin/AdminSubmissionDetails';
import { ReviewDecisionForm } from '@/components/admin/ReviewDecisionForm';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getReadinessAudit } from '@/lib/agent-telemetry-db';
import { readinessInputFromProductRow, scoreProductReadiness } from '@/lib/readiness-score';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Review submission' };
export default async function ReviewSubmission({params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  await requireAdmin(`/admin/products/${id}`);
  if(!z.uuid().safeParse(id).success)notFound();
  const submission=await getSubmissionVersion(id,false);
  if(!submission||submission.product.status==='draft')notFound();
  const {product,extra,categories}=submission;
  const next=(await getAdminSubmissions('pending','',1)).rows.filter(p=>p.id!==id).slice(0,1);
  const review=readModeration(extra.moderation);
  const audit=await getReadinessAudit(id);
  const readiness=scoreProductReadiness(readinessInputFromProductRow(product,extra,categories.length,80),audit?.onsite??null);
  const OutcomeIcon=product.status==='rejected'?XCircle:product.status==='changes_requested'?MessageSquareText:CheckCircle2;
  const outcomeTitle=product.status==='rejected'?'Submission rejected':product.status==='changes_requested'?'Changes requested':'Product published';
  return <>{submission.hasRevision&&<div className="rounded-md border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">Reviewing an update. The previously approved listing remains live until these changes are approved.</div>}<AdminHeading eyebrow="Product review" title={product.status==='pending'?'Review submission':'Submission details'} description={`${product.name} · Submitted ${adminDate(product.createdAt)}${product.status==='pending'?' · '+waitingTime(product.updatedAt):''}`} back="/admin/products" action={<StatusBadge status={product.status}/>}/><div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_350px]"><AdminSubmissionDetails product={product} extra={extra} categories={categories}/><aside className="space-y-5 xl:sticky xl:top-24">{product.status==='pending'?<ReviewDecisionForm revisionUpdatedAt={submission.hasRevision?product.updatedAt.toISOString():undefined} productId={id} emailEnabled={emailConfigured()}/>:<Card className="gap-0 overflow-hidden py-0"><AdminSectionHeading title={outcomeTitle} description={launchStatusCopy(product.status).description} action={<OutcomeIcon className="size-4 text-muted-foreground"/>}/><CardContent className="space-y-4 p-5"><StatusBadge status={product.status}/>{review?.reason&&<div className="rounded-md border border-border bg-slate-50 p-4"><p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Feedback shared with maker</p><p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{review.reason}</p></div>}{review&&<p className="text-[11px] text-muted-foreground">Reviewed {adminDate(review.reviewedAt)}</p>}{product.status==='approved'&&<Button variant="outline" className="w-full" asChild><Link href={`/products/${product.slug}`} target="_blank">View live product<ExternalLink/></Link></Button>}{next[0]&&<Button className="w-full" asChild><Link href={`/admin/products/${next[0].id}`}>Review next submission<ArrowRight/></Link></Button>}</CardContent></Card>}<Card className="gap-3 bg-slate-50/70 shadow-none"><CardHeader><CardTitle className="flex items-center justify-between text-xs"><span>Listing readiness</span><span className="font-mono">{readiness.listingScore}/85</span></CardTitle></CardHeader><CardContent className="space-y-2 text-xs text-muted-foreground">{readiness.topFixes.filter(f=>f.pillar!=='onsite_bridge').slice(0,4).map(f=><p key={f.id}>• Missing: <strong className="text-slate-700">{f.label}</strong></p>)}{!readiness.topFixes.filter(f=>f.pillar!=='onsite_bridge').length&&<p className="text-emerald-700">All on-platform AEO facts are populated.</p>}</CardContent></Card><Card className="gap-3 bg-slate-50/70 shadow-none"><CardHeader><CardTitle className="flex items-center gap-2 text-xs"><ShieldCheck className="size-4"/>Before you decide</CardTitle></CardHeader><CardContent><ul className="list-disc space-y-2.5 pl-4 text-xs leading-relaxed text-muted-foreground"><li>Open the official website and confirm the product works.</li><li>Check that the description and screenshots match.</li><li>Keep feedback specific and useful to the maker.</li></ul></CardContent></Card></aside></div></>;
}
