import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  deliverablesToCsv,
  fulfillmentProgress,
  parseBulkDeliverables,
  validHttpUrl,
} from '../lib/fulfillment';

test('parseBulkDeliverables parses comma and pipe lines and rejects unsafe protocols', () => {
  const parsed = parseBulkDeliverables(`
    # comment line
    G2, https://www.g2.com, submitted
    SourceForge | https://sourceforge.net | live | https://sourceforge.net/projects/acme
    Evil, javascript:alert(1), live
    BadAuth, https://user:pass@example.com, queued
  `);

  assert.equal(parsed.length, 2);
  assert.deepEqual(parsed[0], {
    directoryName: 'G2',
    directoryUrl: 'https://www.g2.com/',
    status: 'submitted',
    liveUrl: null,
  });
  assert.deepEqual(parsed[1], {
    directoryName: 'SourceForge',
    directoryUrl: 'https://sourceforge.net/',
    status: 'live',
    liveUrl: 'https://sourceforge.net/projects/acme',
  });
  assert.equal(validHttpUrl('ftp://example.com'), null);
});

test('fulfillmentProgress computes live percentage and verified dofollow count', () => {
  const progress = fulfillmentProgress(
    [
      { status: 'live', linkFollowed: true },
      { status: 'live', linkFollowed: false },
      { status: 'submitted', linkFollowed: null },
      { status: 'queued', linkFollowed: null },
    ],
    10,
  );
  assert.equal(progress.total, 10);
  assert.equal(progress.live, 2);
  assert.equal(progress.submitted, 1);
  assert.equal(progress.queued, 1);
  assert.equal(progress.verifiedDofollow, 1);
  assert.equal(progress.percent, 20);
});

test('deliverablesToCsv neutralizes spreadsheet formula injection', () => {
  const csv = deliverablesToCsv([
    {
      directoryName: '=HYPERLINK("https://evil.test")',
      directoryUrl: 'https://example.com',
      referenceDr: 91,
      status: 'live',
      liveUrl: 'https://example.com/acme',
      linkFound: true,
      linkFollowed: true,
      verifiedAt: '2026-12-01T00:00:00Z',
    },
  ]);
  assert.ok(csv.includes('"\'=HYPERLINK(""https://evil.test"")"'));
  assert.ok(csv.includes('"Dofollow"'));
});
