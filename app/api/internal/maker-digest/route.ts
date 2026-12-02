import { authorizeInternalJob } from '@/lib/internal-auth';
import { enqueueWeeklyMakerDigests } from '@/lib/maker-digest-db';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

async function handle(request: Request) {
  const denied = authorizeInternalJob(request, [
    'CRON_SECRET',
    'MAKER_DIGEST_JOB_SECRET',
    'REVIEW_EMAIL_JOB_SECRET',
  ]);
  if (denied) return denied;
  const result = await enqueueWeeklyMakerDigests();
  return Response.json({ ok: true, ...result });
}

export async function GET(request: Request) {
  return handle(request);
}

export async function POST(request: Request) {
  return handle(request);
}
