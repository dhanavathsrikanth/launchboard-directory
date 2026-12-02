import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SubmissionProgress } from '@/components/SubmissionProgress';
import type { ModerationRecord } from '@/lib/moderation';

export const metadata = { title: 'Approval status preview', robots: { index: false, follow: false } };

export default async function ApprovalPreview({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  if (process.env.NODE_ENV !== 'development') notFound();
  const options = [['pending', 'In review'], ['approved', 'Live'], ['changes_requested', 'Needs changes'], ['rejected', 'Rejected'], ['draft', 'Draft']] as const;
  const query = await searchParams;
  const status = options.some(([value]) => value === query.status) ? query.status! : 'pending';
  const review: ModerationRecord | null = ['approved', 'changes_requested', 'rejected'].includes(status) ? { decision: status === 'approved' ? 'approve' : status === 'changes_requested' ? 'request_changes' : 'reject', reason: 'Sample reviewer feedback.', reviewedAt: '2026-10-25T09:00:00Z', reviewerId: 'preview' } : null;
  return <div className="mx-auto max-w-lg py-8">
    <p className="mb-2 text-xs text-muted-foreground">Development preview · sample data</p>
    <h1 className="mb-5 text-xl font-semibold">Maker submission progress</h1>
    <nav aria-label="Preview status" className="mb-6 flex flex-wrap gap-2">{options.map(([value, label]) => <Link key={value} href={`/dev/approval-status?status=${value}`} aria-current={status === value ? 'page' : undefined} className={`rounded-md border px-3 py-2 text-xs ${status === value ? 'border-slate-900 bg-slate-900 text-white' : 'bg-white text-slate-600'}`}>{label}</Link>)}</nav>
    <SubmissionProgress status={status} createdAt="2026-10-24T12:00:00Z" review={review} />
  </div>;
}
