import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateUnsubscribeToken, verifyUnsubscribeToken } from '../lib/newsletter';

test('newsletter unsubscribe token generates and validates securely', () => {
  const email = 'maker@example.com';
  const token = generateUnsubscribeToken(email);
  assert.ok(token);
  assert.equal(typeof token, 'string');
  assert.equal(token.length, 64); // SHA-256 hex length

  // Verification
  assert.equal(verifyUnsubscribeToken(email, token), true);
  assert.equal(verifyUnsubscribeToken('  MAKER@example.com ', token), true); // normalized
  assert.equal(verifyUnsubscribeToken('other@example.com', token), false);
  assert.equal(verifyUnsubscribeToken(email, 'invalid-token-123'), false);
  assert.equal(verifyUnsubscribeToken('', token), false);
  assert.equal(verifyUnsubscribeToken(email, ''), false);
});
