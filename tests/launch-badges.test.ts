import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderBadgeSvg, resolveBadgeEligibility } from '../lib/launch-badges';
import { isWeekClosed } from '../lib/weeks';

test('enforces server-side badge eligibility and never leaks unescaped XSS markup', () => {
  assert.equal(
    resolveBadgeEligibility({ name: 'Acme', variant: 'rating', reviewCount: 0 }),
    'listed',
  );
  assert.equal(
    resolveBadgeEligibility({ name: 'Acme', variant: 'rating', reviewCount: 3, reviewAvg: 4.8 }),
    'rating',
  );
  assert.equal(
    resolveBadgeEligibility({ name: 'Acme', variant: 'ai-ready', readinessScore: 70 }),
    'listed',
  );
  assert.equal(
    resolveBadgeEligibility({ name: 'Acme', variant: 'ai-ready', readinessScore: 90 }),
    'ai-ready',
  );

  const rendered = renderBadgeSvg({
    name: '<script>alert(1)</script>',
    variant: 'rank',
    theme: 'gold',
    rank: 1,
    launchWeek: '2026-W48',
    weekClosed: true,
    hasLaunched: true,
    upvotes: 84,
  });
  assert.equal(rendered.resolvedVariant, 'rank');
  assert.ok(!rendered.svg.includes('<script>'));
  assert.ok(rendered.svg.includes('#1 LAUNCH'));
  assert.ok(rendered.svg.includes('▲ 84'));
});

test('isWeekClosed correctly identifies closed vs active/future ISO weeks', () => {
  // Week 48 of 2026 runs Nov 23 - Nov 29, 2026 UTC; Week 49 starts Nov 30, 2026 00:00 UTC.
  assert.equal(isWeekClosed(2026, 48, new Date('2026-11-29T23:59:59Z')), false);
  assert.equal(isWeekClosed(2026, 48, new Date('2026-11-30T00:00:00Z')), true);
  assert.equal(isWeekClosed(2026, 49, new Date('2026-12-02T12:00:00Z')), false);
});
