import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAttributedUrl,
  classifyEntrySurface,
  readUtmConfig,
  sanitizeContext,
  surfaceFromPathname,
} from '../lib/attribution';

test('buildAttributedUrl preserves existing query params, hashes, and maker-supplied utm_source', () => {
  const withQuery = buildAttributedUrl('https://acme.dev/pricing?plan=pro#faq', {
    surface: 'weekly_board',
    slug: 'acmeflow',
    context: '2026-w49',
  });
  const parsed = new URL(withQuery);
  assert.equal(parsed.pathname, '/pricing');
  assert.equal(parsed.searchParams.get('plan'), 'pro');
  assert.equal(parsed.searchParams.get('utm_source'), 'launchboard');
  assert.equal(parsed.searchParams.get('utm_medium'), 'weekly_board');
  assert.equal(parsed.searchParams.get('utm_campaign'), 'acmeflow');
  assert.equal(parsed.searchParams.get('utm_content'), '2026-w49');
  assert.equal(parsed.hash, '#faq');

  const customSource = buildAttributedUrl('https://acme.dev/?utm_source=partner', {
    surface: 'compare_page',
    slug: 'acme',
    context: 'acme-vs-beta',
  });
  const parsedCustom = new URL(customSource);
  assert.equal(parsedCustom.searchParams.get('utm_source'), 'partner');
  assert.equal(parsedCustom.searchParams.get('utm_medium'), 'compare_page');
  assert.equal(parsedCustom.searchParams.get('utm_campaign'), 'acme-vs-beta');
});

test('buildAttributedUrl respects utmEnabled=false and rejects non-http protocols', () => {
  assert.equal(
    buildAttributedUrl('https://acme.dev/', {
      surface: 'product_hero',
      slug: 'acme',
      utmEnabled: false,
    }),
    'https://acme.dev/',
  );
  assert.equal(
    buildAttributedUrl('javascript:alert(1)', {
      surface: 'product_hero',
      slug: 'acme',
    }),
    'javascript:alert(1)',
  );
});

test('classifyEntrySurface detects internal surfaces, compare pairs, and badge referrals', () => {
  const cmp = classifyEntrySurface({
    referrer: 'https://launchboard.test/compare/acme-vs-linear',
    currentOrigin: 'https://launchboard.test',
    website: 'https://acme.dev',
    currentSlug: 'acme',
  });
  assert.equal(cmp.surface, 'compare_page');
  assert.deepEqual(cmp.comparePair, ['acme', 'linear']);
  assert.equal(cmp.isBadgeReferral, false);

  const badgeDomain = classifyEntrySurface({
    referrer: 'https://www.acme.dev/footer',
    currentOrigin: 'https://launchboard.test',
    website: 'https://acme.dev',
    currentSlug: 'acme',
  });
  assert.equal(badgeDomain.isBadgeReferral, true);
  assert.equal(badgeDomain.context, 'badge');

  const badgeParam = classifyEntrySurface({
    referrer: '',
    search: '?via=badge',
    website: 'https://acme.dev',
    currentSlug: 'acme',
  });
  assert.equal(badgeParam.isBadgeReferral, true);

  assert.equal(surfaceFromPathname('/alternatives/notion').surface, 'alternatives_hub');
  assert.equal(surfaceFromPathname('/categories/ai').context, 'ai');
  assert.equal(sanitizeContext(' Dev Tools!! '), 'dev-tools');
  assert.deepEqual(readUtmConfig(undefined), {
    utmEnabled: true,
    utmSource: 'launchboard',
    utmCampaign: '',
  });
});
