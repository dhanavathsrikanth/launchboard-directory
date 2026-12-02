import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  readinessInputFromFacts,
  scoreProductReadiness,
  synthesizeAiPreview,
  type ReadinessInput,
} from '../lib/readiness-score';
import { generateJsonLdSnippet, generateLlmsSnippet, generateRobotsSnippet } from '../lib/readiness-fixes';
import type { PublicProductFacts } from '../lib/product-facts';

const richInput: ReadinessInput = {
  name: 'AcmeFlow',
  tagline: 'Automated changelog and release notes for dev teams',
  description: 'A'.repeat(420),
  logoUrl: 'https://example.com/logo.png',
  website: 'https://acmeflow.dev',
  pricingType: 'paid',
  startingPrice: 29,
  currency: 'USD',
  categoriesCount: 2,
  platforms: ['Web', 'GitHub'],
  audience: ['Engineering leads', 'DevRel teams'],
  useCases: ['Release automation', 'Customer changelogs', 'API diff summaries'],
  tags: ['developer-tools', 'changelog'],
  tech: ['Next.js', 'Postgres'],
  alternatives: ['Linear', 'Canny'],
  problem: 'Developers waste hours every sprint rewriting git commits into readable product updates.',
  solution: 'AcmeFlow turns merged pull requests into structured release notes synced to your docs.',
  unique: 'Zero-config PR clustering with deterministic markdown twins and webhook alerts.',
  screenshotsCount: 3,
  hasVideo: true,
  reviewsCount: 2,
  makerProfilePercent: 100,
  badgeValid: true,
};

test('rich listing with full onsite AEO scores 100/100', () => {
  const report = scoreProductReadiness(richInput, {
    checkedAt: '2026-12-01T00:00:00Z',
    websiteUrl: 'https://acmeflow.dev',
    robotsStatus: 200,
    robotsAllowsAiSearch: true,
    robotsBlockedBots: [],
    llmsStatus: 200,
    llmsPresent: true,
    llmsScore: 100,
    hasSoftwareSchema: true,
    seoScore: 95,
  });
  assert.equal(report.listingScore, 85);
  assert.equal(report.onsiteScore, 15);
  assert.equal(report.totalScore, 100);
  assert.equal(report.grade, 'ai-ready');
  assert.equal(report.topFixes.length, 0);
});

test('thin paid listing loses points for missing price, narrative, and use cases', () => {
  const report = scoreProductReadiness({
    name: 'ThinApp',
    tagline: 'ThinApp',
    description: 'Short description.',
    logoUrl: 'data:image/svg+xml;base64,abc',
    pricingType: 'paid',
    startingPrice: null,
    currency: null,
    categoriesCount: 0,
    platforms: [],
    audience: [],
    useCases: [],
    tags: [],
    tech: [],
    alternatives: [],
    screenshotsCount: 0,
    hasVideo: false,
    reviewsCount: 0,
    makerProfilePercent: 20,
    badgeValid: false,
  });
  assert.equal(report.listingScore, 0);
  assert.equal(report.totalScore, 0);
  assert.equal(report.grade, 'needs-work');
  assert.equal(report.topFixes.length, 5);
});

test('synthesizes AI preview and safe fix kit snippets from PublicProductFacts', () => {
  const facts: PublicProductFacts = {
    id: '11111111-1111-4111-8111-111111111111',
    slug: 'acmeflow',
    name: 'AcmeFlow',
    tagline: 'Automated changelog for teams',
    description: 'A detailed description of AcmeFlow for software engineers.',
    url: 'https://launchboard.example/products/acmeflow',
    website: 'https://acmeflow.dev',
    logoUrl: 'https://launchboard.example/api/product-logo/acmeflow',
    premium: false,
    pricing: 'paid',
    pricingLabel: 'Paid',
    startingPrice: null,
    currency: null,
    categories: ['Developer Tools'],
    platforms: ['Web'],
    audience: [],
    useCases: [],
    tags: ['changelog'],
    tech: [],
    alternatives: [],
    problem: '',
    solution: '',
    differentiator: '',
    screenshots: [],
    reviews: 0,
    rating: null,
    upvotes: 10,
    launchWeek: '2026-W49',
    publishedAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
    maker: 'Ada',
    source: 'Maker-provided product information.',
    markdown: 'https://launchboard.example/api/md/acmeflow',
  };

  const preview = synthesizeAiPreview(facts);
  assert.equal(preview.find((q) => q.question.includes('cost'))?.status, 'missing');
  assert.equal(preview.find((q) => q.question.includes('built for'))?.status, 'missing');

  const input = readinessInputFromFacts(facts, { badgeValid: false }, { makerProfilePercent: 50 });
  assert.equal(input.description, 'A detailed description of AcmeFlow for software engineers.');

  const llms = generateLlmsSnippet(facts);
  assert.ok(llms.includes('# AcmeFlow'));
  assert.ok(llms.includes(facts.markdown));

  const jsonld = generateJsonLdSnippet({ ...facts, name: 'Acme</script>Flow' });
  assert.ok(!jsonld.includes('Acme</script>Flow'));
  assert.ok(jsonld.includes('\\u003c/script>'));

  assert.ok(generateRobotsSnippet().includes('OAI-SearchBot'));
});
