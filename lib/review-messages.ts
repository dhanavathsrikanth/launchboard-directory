import type { ModerationDecision } from './moderation';

export function reviewMessage(name: string, decision: ModerationDecision, reason: string) {
  const outcome = decision === 'approve' ? 'was approved and is now live.' : decision === 'reject' ? 'was rejected.' : 'needs changes before it can go live.';
  return `${name} ${outcome}${reason ? ` Reviewer feedback: ${reason}` : ''}`;
}

export function submissionMessage(name: string) {
  return `${name} is waiting for review before going live.`;
}

export function reviewEmail(name: string, decision: ModerationDecision, reason: string, statusUrl: string, liveUrl?: string) {
  const subject = `${name}: ${decision === 'approve' ? 'your product is live' : decision === 'reject' ? 'submission rejected' : 'changes requested'}`.replace(/[\r\n]+/g, ' ');
  const text = `${reviewMessage(name, decision, reason)}\n\nView your review and next steps: ${statusUrl}${decision === 'approve' ? (liveUrl ? `\n\nView your live listing: ${liveUrl}` : '') : '\n\nUpdate your listing from the status page and resubmit when you have addressed the feedback.'}`;
  return { subject, text };
}

export function retryDelay(attempt: number) {
  return Math.min(3600, 30 * 2 ** Math.max(0, attempt - 1));
}
