import test from 'node:test';
import assert from 'node:assert/strict';
import { currentDigestWeekKey, digestHeadline, formatMakerDigestEmail, previousIsoWeekKey } from '../lib/maker-digest';

test('digest week keys use ISO UTC weeks', () => {
  const monday = new Date('2026-12-07T08:00:00Z');
  assert.equal(currentDigestWeekKey(monday), '2026-W50');
  assert.equal(previousIsoWeekKey(monday), '2026-W49');
});

test('formatMakerDigestEmail renders complete plain-text metrics without HTML', () => {
  const { subject, body } = formatMakerDigestEmail(
    {
      userId: '00000000-0000-0000-0000-000000000001',
      makerName: 'Aarav',
      weekKey: '2026-W49',
      sinceDay: '2026-11-30',
      untilDay: '2026-12-06',
      approvedProducts: 2,
      views: 420,
      clicks: 63,
      topSurface: 'home_board',
      topSurfaceClicks: 34,
      liveAiRetrievals: 19,
      crawlers: 112,
      mcpApiReads: 14,
      topAiQuery: 'open source feature flags',
      avgReadinessScore: 86,
      newReviews: 3,
      newComments: 5,
      newLiveLinks: 4,
      bestRank: { productName: 'FlagShip', rank: 2, week: 49, year: 2026 },
    },
    'https://launchboard.dev',
  );

  assert.match(subject, /2026-W49/);
  assert.match(subject, /63 clicks & 33 AI\/MCP reads/);
  assert.match(body, /15\.0% CTR/);
  assert.match(body, /home_board \(34 clicks\)/);
  assert.match(body, /open source feature flags/);
  assert.match(body, /86\/100/);
  assert.match(body, /#2 in Week 49, 2026 \(FlagShip\)/);
  assert.doesNotMatch(body, /<html>/i);

  assert.match(
    digestHeadline({
      userId: 'u',
      makerName: 'Aarav',
      weekKey: '2026-W49',
      sinceDay: '2026-11-30',
      untilDay: '2026-12-06',
      approvedProducts: 2,
      views: 420,
      clicks: 63,
      topSurface: null,
      topSurfaceClicks: 0,
      liveAiRetrievals: 19,
      crawlers: 0,
      mcpApiReads: 14,
      topAiQuery: null,
      avgReadinessScore: null,
      newReviews: 0,
      newComments: 0,
      newLiveLinks: 4,
      bestRank: null,
    }),
    /63 clicks, 33 AI\/MCP reads, 4 new live backlinks/,
  );
});
