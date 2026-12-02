import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLaunchKit } from '../lib/launch-kit';
import type { PublicProductFacts } from '../lib/product-facts';

const baseFacts: PublicProductFacts = {
  id: '22222222-2222-4222-8222-222222222222',
  slug: 'acmeflow',
  name: 'AcmeFlow',
  tagline: 'Automated changelog and release notes for dev teams',
  description: 'Turns merged PRs into customer-facing release notes.',
  url: 'https://launchboard.example/products/acmeflow',
  website: 'https://acmeflow.dev',
  logoUrl: 'https://launchboard.example/api/product-logo/acmeflow',
  premium: false,
  pricing: 'paid',
  pricingLabel: 'Paid',
  startingPrice: 29,
  currency: 'USD',
  categories: ['Developer Tools'],
  platforms: ['Web', 'GitHub'],
  audience: ['Engineering teams'],
  useCases: ['Release notes', 'Customer updates'],
  tags: ['changelog'],
  tech: ['Next.js'],
  alternatives: ['Linear'],
  problem: 'Developers spend hours summarizing pull requests into readable changelogs.',
  solution: 'AcmeFlow clusters merged PRs and drafts customer-ready release notes automatically.',
  differentiator: 'Zero-config PR grouping with canonical Markdown twins.',
  screenshots: [],
  reviews: 3,
  rating: 4.9,
  upvotes: 42,
  launchWeek: '2026-W48',
  publishedAt: '2026-11-23T00:00:00Z',
  updatedAt: '2026-11-24T00:00:00Z',
  maker: 'Ada',
  source: 'Maker-provided product information.',
  markdown: 'https://launchboard.example/api/md/acmeflow',
};

test('buildLaunchKit produces factual copy under X length limits and includes launch record', () => {
  const kit = buildLaunchKit(baseFacts, {
    rank: 2,
    finalized: true,
    launchWeek: '2026-W48',
    hasLaunched: true,
    readinessScore: 92,
  });

  assert.ok(kit.xSingle.length <= 280);
  assert.equal(kit.xThread.length, 4);
  for (const post of kit.xThread) {
    assert.ok(post.length <= 280, `Thread post exceeded 280 chars: ${post.length}`);
  }
  assert.ok(kit.linkedinPost.includes('Finished #2 (2026-W48)'));
  assert.ok(kit.linkedinPost.includes('Paid (from 29 USD)'));
  assert.ok(kit.pressKitMarkdown.includes('AI & AEO readiness score: 92/100'));
});

test('buildLaunchKit omits missing narrative sections without fabricating content', () => {
  const minimal = buildLaunchKit(
    { ...baseFacts, problem: '', solution: '', differentiator: '', useCases: [], startingPrice: null, currency: null },
    { rank: 14, finalized: false, launchWeek: '2026-W49', hasLaunched: true },
  );
  assert.ok(!minimal.linkedinPost.includes('Problem we set out to solve'));
  assert.ok(!minimal.linkedinPost.includes('What makes it different'));
  assert.ok(minimal.linkedinPost.includes('Live on Launchboard'));
});
