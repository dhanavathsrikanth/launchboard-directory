import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateOnsiteBodies } from '../lib/readiness-onsite-eval';

test('passes all onsite AEO checks when robots allows AI search, llms.txt is valid, and SoftwareApplication schema exists', () => {
  const result = evaluateOnsiteBodies({
    websiteUrl: 'https://acme.dev/',
    page: {
      url: 'https://acme.dev/',
      status: 200,
      headers: {},
      body: `<html lang="en"><head><title>AcmeFlow — Automated Release Notes for Dev Teams</title><meta name="description" content="${'A'.repeat(130)}"><meta name="viewport" content="width=device-width"><meta property="og:title" content="AcmeFlow"><meta property="og:image" content="https://acme.dev/og.png"><link rel="canonical" href="https://acme.dev/"><script type="application/ld+json">{"@context":"https://schema.org","@type":"SoftwareApplication","name":"AcmeFlow","operatingSystem":"Web"}</script></head><body><h1>AcmeFlow</h1></body></html>`,
    },
    robots: {
      status: 200,
      body: 'User-agent: OAI-SearchBot\nAllow: /\n\nUser-agent: *\nAllow: /\nSitemap: https://acme.dev/sitemap.xml',
    },
    llms: {
      status: 200,
      body: '# AcmeFlow\n\n> Automated release notes\n\n## Docs\n\n- [Guide](https://acme.dev/docs)',
    },
  });

  assert.equal(result.robotsAllowsAiSearch, true);
  assert.deepEqual(result.robotsBlockedBots, []);
  assert.equal(result.llmsPresent, true);
  assert.equal(result.hasSoftwareSchema, true);
  assert.equal(result.seoScore, 100);
});

test('flags specific AI bots blocked in robots.txt and HTML masquerading as llms.txt', () => {
  const result = evaluateOnsiteBodies({
    websiteUrl: 'https://acme.dev/',
    page: {
      url: 'https://acme.dev/',
      status: 200,
      headers: {},
      body: '<html><head><title>Acme</title></head><body><h1>Acme</h1></body></html>',
    },
    robots: {
      status: 200,
      body: 'User-agent: OAI-SearchBot\nDisallow: /\n\nUser-agent: ClaudeBot\nDisallow: /\n\nUser-agent: *\nAllow: /',
    },
    llms: {
      status: 200,
      body: '<!doctype html><html><body>Not found</body></html>',
    },
  });

  assert.equal(result.robotsAllowsAiSearch, false);
  assert.deepEqual(result.robotsBlockedBots, ['OAI-SearchBot', 'ClaudeBot']);
  assert.equal(result.llmsPresent, false);
  assert.equal(result.hasSoftwareSchema, false);
});
