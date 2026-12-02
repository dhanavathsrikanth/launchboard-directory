import test from 'node:test';
import assert from 'node:assert/strict';
import { authorizeInternalJob, hasValidInternalBearer } from '../lib/internal-auth';

test('authorizeInternalJob accepts CRON_SECRET and job-specific secrets, and rejects missing or wrong tokens', async () => {
  const prevCron = process.env.CRON_SECRET;
  const prevJob = process.env.MAKER_DIGEST_JOB_SECRET;

  try {
    delete process.env.CRON_SECRET;
    delete process.env.MAKER_DIGEST_JOB_SECRET;

    const unconfigured = authorizeInternalJob(new Request('https://example.com'), [
      'CRON_SECRET',
      'MAKER_DIGEST_JOB_SECRET',
    ]);
    assert.equal(unconfigured?.status, 503);

    process.env.CRON_SECRET = 'cron_secret_123';
    process.env.MAKER_DIGEST_JOB_SECRET = 'digest_secret_456';

    assert.equal(
      authorizeInternalJob(
        new Request('https://example.com', { headers: { authorization: 'Bearer cron_secret_123' } }),
        ['CRON_SECRET', 'MAKER_DIGEST_JOB_SECRET'],
      ),
      null,
    );
    assert.equal(
      authorizeInternalJob(
        new Request('https://example.com', { headers: { authorization: 'Bearer digest_secret_456' } }),
        ['CRON_SECRET', 'MAKER_DIGEST_JOB_SECRET'],
      ),
      null,
    );

    const wrong = authorizeInternalJob(
      new Request('https://example.com', { headers: { authorization: 'Bearer wrong' } }),
      ['CRON_SECRET', 'MAKER_DIGEST_JOB_SECRET'],
    );
    assert.equal(wrong?.status, 401);
    assert.equal(
      hasValidInternalBearer(
        new Request('https://example.com', { headers: { authorization: 'Bearer digest_secret_456' } }),
        ['CRON_SECRET', 'MAKER_DIGEST_JOB_SECRET'],
      ),
      true,
    );
  } finally {
    if (prevCron === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = prevCron;
    if (prevJob === undefined) delete process.env.MAKER_DIGEST_JOB_SECRET;
    else process.env.MAKER_DIGEST_JOB_SECRET = prevJob;
  }
});
