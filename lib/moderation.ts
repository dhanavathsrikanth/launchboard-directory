import { z } from 'zod';
import { hasLaunchStarted } from './launch-policy';

export const moderationInput = z.object({
  productId: z.string().uuid('Choose a valid submission.'),
  decision: z.enum(['approve', 'reject', 'request_changes']),
  reason: z.string().trim().max(1000, 'Keep feedback under 1,000 characters.'),
}).refine(value => value.decision === 'approve' || value.reason.length >= 10, {
  message: 'Explain the rejection or requested changes in at least 10 characters.', path: ['reason'],
});

export function launchStatusCopy(status: string,launchWeek='') {
  if(status==='approved'&&!hasLaunchStarted(launchWeek))return {label:'Scheduled',title:'Your launch is scheduled',description:`Your product page is public. Your weekly board placement and community activity open in ${launchWeek}, Monday at 00:00 UTC.`};
  switch (status) {
    case 'pending': return { label: 'In review', title: 'Your launch is in the review queue', description: 'Your submission is saved. The team will review your listing before it appears publicly.' };
    case 'approved': return { label: 'Live', title: 'Your launch is live', description: 'Your product page is public and your launch is on the weekly board.' };
    case 'changes_requested': return { label: 'Needs changes', title: 'A few changes are needed', description: 'Read the reviewer’s feedback, update your listing, and submit it again.' };
    case 'rejected': return { label: 'Rejected', title: 'Your submission was rejected', description: 'Read the reviewer’s reason below. Your listing is private. Address the feedback before submitting again.' };
    default: return { label: 'Draft', title: 'Your draft is saved', description: 'Only you can see this draft. Finish the essentials and submit when ready.' };
  }
}

export type ModerationDecision = 'approve' | 'reject' | 'request_changes';
export type ModerationRecord = { decision: ModerationDecision; reason: string; reviewedAt: string; reviewerId: string };
export function readModeration(value: unknown): ModerationRecord | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  return (record.decision === 'approve' || record.decision === 'reject' || record.decision === 'request_changes') && typeof record.reason === 'string' && typeof record.reviewedAt === 'string' && typeof record.reviewerId === 'string'
    ? record as ModerationRecord : null;
}
