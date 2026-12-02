import '@/lib/env';
import assert from 'node:assert/strict';
import { sql } from '@/lib/db';
import {
  formatWebhookBody,
  generateWebhookSecret,
  parseWebhookUrl,
  signWebhookPayload,
  verifyWebhookSignature,
} from '@/lib/webhooks';
import { formatMakerDigestEmail } from '@/lib/maker-digest';

async function main() {
  const [hooks, outbox, digestLog, dedup] = await Promise.all([
    sql`select count(*)::int as c from maker_webhooks`,
    sql`select count(*)::int as c from webhook_outbox`,
    sql`select count(*)::int as c from maker_digest_log`,
    sql`select count(*)::int as c from maker_event_dedup`,
  ]);

  console.log('Webhook & digest tables reachable:', {
    makerWebhooks: Number(hooks[0]?.c ?? 0),
    webhookOutbox: Number(outbox[0]?.c ?? 0),
    makerDigestLog: Number(digestLog[0]?.c ?? 0),
    makerEventDedup: Number(dedup[0]?.c ?? 0),
  });

  // Verify SSRF validation + HMAC signing roundtrip.
  assert.equal(parseWebhookUrl('https://127.0.0.1/hook').ok, false);
  assert.equal(parseWebhookUrl('http://example.com/hook').ok, false);
  const parsed = parseWebhookUrl('https://hooks.slack.com/services/T123/B456/XYZ');
  assert.equal(parsed.ok, true);
  if (parsed.ok) assert.equal(parsed.kind, 'slack');

  const secret = generateWebhookSecret();
  const body = JSON.stringify(
    formatWebhookBody(
      'json',
      {
        id: 'verify-1',
        event: 'review.created',
        createdAt: new Date().toISOString(),
        data: { productName: 'CheckApp', rating: 5, authorName: 'Tester' },
      },
      'https://launchboard.dev',
    ),
  );
  const nowSec = Math.floor(Date.now() / 1000);
  const sig = signWebhookPayload(secret, nowSec, body);
  assert.equal(verifyWebhookSignature(secret, sig, body, 300, nowSec + 5), true);

  const preview = formatMakerDigestEmail(
    {
      userId: '00000000-0000-0000-0000-000000000001',
      makerName: 'Tester',
      weekKey: '2026-W49',
      sinceDay: '2026-11-30',
      untilDay: '2026-12-06',
      approvedProducts: 1,
      views: 100,
      clicks: 12,
      topSurface: 'home_board',
      topSurfaceClicks: 7,
      liveAiRetrievals: 5,
      crawlers: 18,
      mcpApiReads: 3,
      topAiQuery: 'saas billing api',
      avgReadinessScore: 91,
      newReviews: 1,
      newComments: 2,
      newLiveLinks: 3,
      bestRank: { productName: 'CheckApp', rank: 1, week: 49, year: 2026 },
    },
    'https://launchboard.dev',
  );
  assert.match(preview.subject, /2026-W49/);

  try {
    const ping = await fetch('http://localhost:3003/api/internal/webhooks', { method: 'POST' });
    console.log('Live /api/internal/webhooks auth check HTTP status:', ping.status);
  } catch {
    console.log('Skipping live HTTP webhook endpoint checks (no server listening at http://localhost:3003).');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
