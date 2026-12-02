import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reviewEmail, reviewMessage, retryDelay } from '../lib/review-messages';
import { sendQueuedEmail, EmailDeliveryError } from '../lib/email-transport';

const email = { id: '123', sender: 'Review <review@example.com>', recipient: 'maker@example.com', subject: 'Review outcome', body: 'Reason: <script> is plain text.\n\nhttps://example.com/dashboard' };

test('all review outcomes include feedback and the maker status link', () => {
  for (const decision of ['approve','reject','request_changes'] as const) {
    const reason = 'Please provide a working product link.';
    const result = reviewEmail('Acme', decision, reason, 'https://example.com/status', 'https://example.com/products/acme');
    assert.ok(result.text.includes(reason));
    assert.ok(result.text.includes('https://example.com/status'));
    assert.ok(reviewMessage('Acme', decision, reason).includes(reason));
    assert.equal(result.text.includes('is now live'), decision === 'approve');
    if (decision === 'approve') assert.ok(result.text.includes('https://example.com/products/acme'));
  }
  assert.ok(!reviewEmail('Acme\r\nInjected', 'reject', 'Reason provided', '/status', '/live').subject.includes('\n'));
});

test('provider receives private recipient, plain text, and a stable idempotency key across retries', async () => {
  const requests: RequestInit[] = [];
  const request = (async (url, init) => {
    assert.equal(url, 'https://api.resend.com/emails');
    requests.push(init!);
    return Response.json({id:'provider-123'});
  }) as typeof fetch;
  assert.equal(await sendQueuedEmail(email, 'test-key', request), 'provider-123');
  await sendQueuedEmail(email, 'test-key', request);
  assert.equal(new Headers(requests[0].headers).get('Idempotency-Key'), new Headers(requests[1].headers).get('Idempotency-Key'));
  const body = JSON.parse(String(requests[0].body));
  assert.deepEqual(body.to, [email.recipient]);
  assert.equal(body.text, email.body);
  assert.equal(body.html, undefined);
});

test('rate limits and server failures can retry, invalid provider credentials do not loop', async () => {
  for (const status of [429,500,503,401,403,422]) {
    const request = (async () => new Response('', {status, headers:{'retry-after':'60'}})) as typeof fetch;
    await assert.rejects(sendQueuedEmail(email,'test-key',request), (error: unknown) => {
      assert.ok(error instanceof EmailDeliveryError);
      assert.equal(error.retryable, status === 429 || status >= 500);
      assert.equal(error.retryAfter,60);
      return true;
    });
  }
  assert.equal(retryDelay(1),30);
  assert.ok(retryDelay(5)>retryDelay(2));
  assert.equal(retryDelay(20),3600);
});

test('network failure remains retryable and missing provider acknowledgement is not called sent', async () => {
  await assert.rejects(sendQueuedEmail(email,'key',(async()=>{throw new TypeError('Network failed');}) as typeof fetch));
  await assert.rejects(sendQueuedEmail(email,'key',(async()=>Response.json({})) as typeof fetch), /message id/);
});
