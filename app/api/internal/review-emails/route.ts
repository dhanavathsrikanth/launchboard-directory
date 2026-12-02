import { authorizeInternalJob } from '@/lib/internal-auth';
import { dispatchReviewEmails } from '@/lib/email-outbox';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

async function handle(request: Request) {
  const denied = authorizeInternalJob(request, ['CRON_SECRET', 'REVIEW_EMAIL_JOB_SECRET']);
  if (denied) return denied;
  const result = await dispatchReviewEmails();
  return Response.json(result, { status: result.configured ? 200 : 503 });
}

export async function GET(request: Request) {
  return handle(request);
}

export async function POST(request: Request) {
  return handle(request);
}
