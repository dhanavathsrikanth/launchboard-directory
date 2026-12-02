import { Check, CircleAlert, Clock3, Rocket, X } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { launchStatusCopy, type ModerationRecord } from '@/lib/moderation';
import styles from './SubmissionProgress.module.css';

type StageState = 'complete' | 'current' | 'upcoming' | 'attention' | 'rejected';

function savedDate(value: Date | string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
}

export function SubmissionProgress({ status, createdAt, review }: { status: string; createdAt: Date | string; review: ModerationRecord | null }) {
  const approved = status === 'approved';
  const pending = status === 'pending';
  const changes = status === 'changes_requested';
  const rejected = status === 'rejected';
  const date = savedDate(createdAt);
  const reviewMatches = (approved && review?.decision === 'approve') || (changes && review?.decision === 'request_changes') || (rejected && review?.decision === 'reject');
  const reviewedDate = reviewMatches && review ? savedDate(review.reviewedAt) : null;
  const steps: { title: string; description: string; state: StageState; date?: string | null }[] = [
    { title: 'Listing saved', description: 'Your product details and images are saved.', state: 'complete', date: date ? `You · ${date}` : null },
    {
      title: approved ? 'Approved by the team' : changes ? 'Changes requested' : rejected ? 'Submission rejected' : pending ? 'Team review' : 'Send for review',
      description: approved ? 'Your listing passed our review.' : changes ? 'Update your listing using the feedback below, then resubmit.' : rejected ? 'Read the reason below before updating and submitting again.' : pending ? 'In the review queue. We’re checking your product details and listing quality.' : 'Complete your listing and submit it when you’re ready.',
      state: approved ? 'complete' : changes ? 'attention' : rejected ? 'rejected' : pending ? 'current' : 'upcoming',
      date: reviewedDate ? `Reviewed · ${reviewedDate}` : null,
    },
    { title: approved ? 'Live on Launchboard' : 'Public launch', description: approved ? 'Your product page is public and your launch is on the weekly board.' : 'After approval, your product appears on its public page and the weekly launch board.', state: approved ? 'complete' : 'upcoming' },
  ];
  return <Card className={styles.card} aria-labelledby="approval-status-title">
    <CardHeader className={styles.header}><h2 id="approval-status-title">Approval status</h2><Badge variant="secondary" className={styles.badge} data-status={status}>{pending && <Clock3 className="size-3" />}{approved && <Check className="size-3" />}{(changes || rejected) && <CircleAlert className="size-3" />}{launchStatusCopy(status).label}</Badge></CardHeader>
    <CardContent className={styles.content}><ol className={styles.timeline} aria-label="Launch progress">
      {steps.map((step, index) => <li key={index} className={styles.step} data-state={step.state} aria-current={step.state === 'current' || step.state === 'attention' || step.state === 'rejected' || (approved && index === 2) ? 'step' : undefined}>
        <span className={styles.marker} aria-hidden="true">{step.state === 'complete' ? <Check className="size-3.5" strokeWidth={2.5} /> : step.state === 'attention' ? <CircleAlert className="size-3.5" /> : step.state === 'rejected' ? <X className="size-3.5" /> : index + 1}</span>
        <div className={styles.stepCopy}><h3>{step.title}<span className="sr-only"> — {step.state === 'complete' ? 'Complete' : step.state === 'current' ? 'In progress' : step.state === 'attention' ? 'Action needed' : step.state === 'rejected' ? 'Rejected' : 'Upcoming'}</span>{approved && index === 2 && <Rocket className="size-3.5" aria-hidden="true" />}</h3>{step.date && <p className={styles.date}>{step.date}</p>}<p className={styles.description}>{step.description}</p></div>
      </li>)}
    </ol></CardContent>
  </Card>;
}
