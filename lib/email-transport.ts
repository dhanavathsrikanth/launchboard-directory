export class EmailDeliveryError extends Error {
  constructor(public status: number, public retryAfter = 0) {
    super(`Email provider returned HTTP ${status}`);
  }
  get retryable() { return this.status === 429 || this.status >= 500; }
}

export type OutgoingEmail = { id: string; recipient: string; sender: string; subject: string; body: string };

/** Plain text preserves reviewer feedback without interpreting it as HTML. */
export async function sendQueuedEmail(email: OutgoingEmail, apiKey: string, request: typeof fetch = fetch): Promise<string> {
  const response = await request('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': `review-email/${email.id}` },
    body: JSON.stringify({ from: email.sender, to: [email.recipient], subject: email.subject, text: email.body }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    const retryAfter = response.headers.get('retry-after');
    const delay = retryAfter && /^\d+$/.test(retryAfter) ? Number(retryAfter) : retryAfter ? Math.max(0, (Date.parse(retryAfter) - Date.now()) / 1000) : 0;
    throw new EmailDeliveryError(response.status, Number.isFinite(delay) ? delay : 0);
  }
  const data = await response.json() as { id?: string };
  if (!data.id) throw new Error('Email provider did not return a message id');
  return data.id;
}
