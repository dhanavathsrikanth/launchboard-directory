import { sql } from './db';
import { EmailDeliveryError, sendQueuedEmail, type OutgoingEmail } from './email-transport';
import { retryDelay } from './review-messages';

export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM && process.env.NEXT_PUBLIC_SITE_URL);
}

/** A persistent lease prevents concurrent workers from sending the same row. */
export async function dispatchReviewEmails(limit = 5) {
  if (!emailConfigured()) return { configured: false, sent: 0, failed: 0 };
  let sent = 0, failed = 0;
  for (let i = 0; i < Math.min(limit, 10); i++) {
    const leaseId = crypto.randomUUID();
    const rows = await sql`
      with candidate as (
        select id from email_outbox where status='pending' and next_attempt_at<=now()
        order by created_at for update skip locked limit 1
      ) update email_outbox e set lease_id=${leaseId}::uuid,next_attempt_at=now()+interval '2 minutes'
      from candidate c where e.id=c.id returning e.*`;
    if (!rows.length) break;
    const row = rows[0];
    const id = String(row.id);
    const attempts = Number(row.attempts);
    // Resend retains idempotency keys for 24h. Never automatically retry beyond that window.
    if (attempts >= 8 || (row.first_attempt_at && Date.now() - new Date(String(row.first_attempt_at)).getTime() >= 23 * 3600000)) {
      await sql`update email_outbox set status='failed',last_error='Automatic retry limit reached; check provider logs before replaying.',lease_id=null where id=${id}::uuid and lease_id=${leaseId}::uuid`;
      failed++; continue;
    }
    const sender = String(row.sender || process.env.EMAIL_FROM);
    await sql`update email_outbox set sender=${sender},attempts=attempts+1,first_attempt_at=coalesce(first_attempt_at,now()) where id=${id}::uuid and lease_id=${leaseId}::uuid`;
    try {
      const email: OutgoingEmail = { id, sender, recipient: String(row.recipient), subject: String(row.subject), body: String(row.body) };
      const providerId = await sendQueuedEmail(email, process.env.RESEND_API_KEY!);
      await sql`update email_outbox set status='sent',sent_at=now(),provider_id=${providerId},last_error=null,lease_id=null where id=${id}::uuid and lease_id=${leaseId}::uuid`;
      sent++;
    } catch (error) {
      const permanent = error instanceof EmailDeliveryError && !error.retryable;
      const delay = Math.max(retryDelay(attempts + 1), error instanceof EmailDeliveryError ? error.retryAfter : 0);
      const message = error instanceof EmailDeliveryError ? error.message : 'Email send or acknowledgement failed; retry scheduled.';
      await sql`update email_outbox set status=${permanent ? 'failed' : 'pending'},last_error=${message},lease_id=null,
        next_attempt_at=now()+(${delay} * interval '1 second') where id=${id}::uuid and lease_id=${leaseId}::uuid`;
      failed++;
    }
  }
  return { configured: true, sent, failed };
}

export async function safelyDispatchReviewEmails() {
  try { return await dispatchReviewEmails(); }
  catch { console.error('Review email worker failed. Committed emails remain in the outbox for retry.'); }
}

export async function reviewEmailCounts() {
  const rows = await sql`select status,count(*)::int as count from email_outbox group by status`;
  return Object.fromEntries(rows.map(row => [String(row.status), Number(row.count)]));
}
