import { test } from 'node:test';
import assert from 'node:assert/strict';
import { launchStatusCopy, moderationInput, readModeration } from '../lib/moderation';

const productId = '395e6c35-7d3e-4fa5-8837-9e6bb7f2bc2c';
test('approval allows an optional note but changes require actionable feedback', () => {
  assert.equal(moderationInput.safeParse({productId, decision:'approve', reason:''}).success, true);
  assert.equal(moderationInput.safeParse({productId, decision:'reject', reason:'   '}).success, false);
  assert.equal(moderationInput.safeParse({productId, decision:'reject', reason:'Please add screenshots showing the actual product.'}).success, true);
  assert.equal(moderationInput.safeParse({productId, decision:'request_changes', reason:''}).success, false);
  assert.equal(moderationInput.safeParse({productId, decision:'request_changes', reason:'Please add screenshots showing the actual product.'}).success, true);
});
test('moderation rejects invalid ids, forged decisions and oversized feedback', () => {
  for (const input of [{productId:'bad-id',decision:'approve',reason:''}, {productId,decision:'admin',reason:''}, {productId,decision:'reject',reason:'x'.repeat(1001)}]) assert.equal(moderationInput.safeParse(input).success, false);
});
test('feedback is trimmed before saving and malformed review records are ignored', () => {
  const parsed = moderationInput.parse({productId,decision:'reject',reason:'  Add a working product link.  '});
  assert.equal(parsed.reason, 'Add a working product link.');
  assert.equal(readModeration({decision:'approve',reason:42}),null);
  const review = {decision:'reject',reason:'Add screenshots.',reviewedAt:'2026-10-23T00:00:00Z',reviewerId:productId};
  assert.deepEqual(readModeration(review),review);
});
test('only approved launches are described as live; unknown states remain private drafts', () => {
  assert.equal(launchStatusCopy('approved').label, 'Live');
  for (const status of ['draft','pending','rejected','changes_requested','unknown']) assert.notEqual(launchStatusCopy(status).label,'Live');
  assert.equal(launchStatusCopy('rejected').label, 'Rejected');
  assert.equal(launchStatusCopy('changes_requested').label, 'Needs changes');
  assert.equal(launchStatusCopy('unknown').label,'Draft');
});
