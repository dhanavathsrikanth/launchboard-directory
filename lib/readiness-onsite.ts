import 'server-only';
import { safeFetch } from './safe-fetch';
import { evaluateOnsiteBodies } from './readiness-onsite-eval';
import type { OnsiteAeoResult } from './readiness-score';

export { evaluateOnsiteBodies };

export async function runOnsiteAeoAudit(websiteUrl: string): Promise<OnsiteAeoResult> {
  const origin = new URL(websiteUrl).origin;

  const [pageRes, robotsRes, llmsRes] = await Promise.allSettled([
    safeFetch(websiteUrl, 0, { timeout: 8000, maxBytes: 3_000_000 }),
    safeFetch(`${origin}/robots.txt`, 0, { timeout: 5000, maxBytes: 250_000 }),
    safeFetch(`${origin}/llms.txt`, 0, { timeout: 5000, maxBytes: 250_000 }),
  ]);

  if (pageRes.status !== 'fulfilled') {
    throw pageRes.reason instanceof Error
      ? pageRes.reason
      : new Error('The website could not be reached for inspection.');
  }
  const page = pageRes.value;

  const robots =
    robotsRes.status === 'fulfilled'
      ? { status: robotsRes.value.status, body: robotsRes.value.body }
      : null;
  const llms =
    llmsRes.status === 'fulfilled'
      ? { status: llmsRes.value.status, body: llmsRes.value.body }
      : null;

  return evaluateOnsiteBodies({ websiteUrl: page.url, page, robots, llms });
}
