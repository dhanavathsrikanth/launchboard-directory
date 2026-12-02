import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectWebhookKind,
  formatWebhookBody,
  generateWebhookSecret,
  maskWebhookSecret,
  normalizeWebhookEvents,
  parseWebhookUrl,
  signWebhookPayload,
  verifyWebhookSignature,
  webhookRetryDelay,
} from '../lib/webhooks';

test('parseWebhookUrl accepts public HTTPS endpoints and detects Slack/Discord/JSON kinds', () => {
  const slack = parseWebhookUrl('https://hooks.slack.com/services/T000/B000/XXX');
  assert.equal(slack.ok, true);
  if (slack.ok) assert.equal(slack.kind, 'slack');

  const discord = parseWebhookUrl('https://discord.com/api/webhooks/123456/abcdef');
  assert.equal(discord.ok, true);
  if (discord.ok) assert.equal(discord.kind, 'discord');

  const custom = parseWebhookUrl('https://api.example.com/webhooks/launchboard');
  assert.equal(custom.ok, true);
  if (custom.ok) assert.equal(custom.kind, 'json');
  assert.equal(detectWebhookKind('https://discordapp.com/api/webhooks/1/2'), 'discord');
});

test('parseWebhookUrl rejects non-HTTPS, credentials, localhost, IPs, and internal hosts', () => {
  for (const bad of [
    'http://example.com/hook',
    'https://user:pass@example.com/hook',
    'https://example.com:8443/hook',
    'https://localhost/hook',
    'https://127.0.0.1/hook',
    'https://169.254.169.254/latest/meta-data',
    'https://metadata.internal/hook',
    'not a url',
  ]) {
    assert.equal(parseWebhookUrl(bad).ok, false, `Expected rejection for ${bad}`);
  }
});

test('signWebhookPayload and verifyWebhookSignature enforce HMAC integrity and timestamp window', () => {
  const secret = generateWebhookSecret();
  assert.ok(secret.startsWith('whsec_'));
  assert.ok(maskWebhookSecret(secret).startsWith('whsec_...'));

  const body = JSON.stringify({ id: 'evt_1', event: 'review.created' });
  const now = 1_780_000_000;
  const sig = signWebhookPayload(secret, now, body);

  assert.equal(verifyWebhookSignature(secret, sig, body, 300, now + 30), true);
  assert.equal(verifyWebhookSignature(secret, sig, body + ' ', 300, now + 30), false);
  assert.equal(verifyWebhookSignature(secret, sig, body, 300, now + 900), false);
  assert.equal(verifyWebhookSignature('whsec_wrong', sig, body, 300, now), false);
});

test('formatWebhookBody formats Block Kit for Slack, embeds for Discord, and raw envelope for JSON', () => {
  const env = {
    id: 'evt-123',
    event: 'deliverable.live' as const,
    createdAt: '2026-12-01T10:00:00.000Z',
    data: {
      productName: 'LaunchKit',
      directoryName: 'BetaList',
      liveUrl: 'https://betalist.com/startups/launchkit',
      followed: true,
    },
  };

  const jsonBody = formatWebhookBody('json', env, 'https://launchboard.dev');
  assert.equal(jsonBody.event, 'deliverable.live');

  const slackBody = formatWebhookBody('slack', env, 'https://launchboard.dev') as { blocks: unknown[]; text: string };
  assert.ok(Array.isArray(slackBody.blocks) && slackBody.blocks.length >= 2);
  assert.match(slackBody.text, /BetaList/);

  const discordBody = formatWebhookBody('discord', env, 'https://launchboard.dev') as {
    embeds: { title: string; fields: unknown[] }[];
  };
  assert.equal(discordBody.embeds.length, 1);
  assert.match(discordBody.embeds[0].title, /BetaList/);
});

test('normalizeWebhookEvents and webhookRetryDelay filter invalid keys and cap backoff', () => {
  assert.deepEqual(normalizeWebhookEvents(['review.created', 'invalid.evt', 'review.created', 'ai.spike']), [
    'review.created',
    'ai.spike',
  ]);
  assert.equal(webhookRetryDelay(1), 30);
  assert.equal(webhookRetryDelay(2), 60);
  assert.equal(webhookRetryDelay(10), 3600);
});
