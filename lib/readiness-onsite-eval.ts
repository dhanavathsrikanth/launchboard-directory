import { checkLlms, checkRobots } from './content-checks';
import { buildSeoReport } from './seo-audit';
import { structuredListingDetails } from './listing-prefill';
import type { OnsiteAeoResult } from './readiness-score';

const AI_SEARCH_BOTS = ['OAI-SearchBot', 'PerplexityBot', 'ClaudeBot', '*'] as const;

export function evaluateOnsiteBodies({
  websiteUrl,
  page,
  robots,
  llms,
}: {
  websiteUrl: string;
  page: { url: string; status: number; body: string; headers: Record<string, string | string[] | undefined> } | null;
  robots: { status: number; body: string } | null;
  llms: { status: number; body: string } | null;
}): OnsiteAeoResult {
  const robotsText = robots && robots.status === 200 ? robots.body : '';
  const blockedBots = robotsText
    ? AI_SEARCH_BOTS.filter((bot) => !checkRobots(robotsText, '/', bot).allowed)
    : [];

  const robotsHardBlocked = Boolean(robots && [401, 403].includes(robots.status));
  const robotsAllowsAiSearch =
    Boolean(page && page.status >= 200 && page.status < 300) &&
    !robotsHardBlocked &&
    blockedBots.length === 0;

  const llmsEval = llms ? checkLlms(llms.body, llms.status) : null;
  const llmsPresent = Boolean(llmsEval && llmsEval.score >= 50);

  let hasSoftwareSchema = false;
  let seoScore: number | null = null;
  if (page && page.status >= 200 && page.status < 300) {
    const html = page.body;
    const prefill = structuredListingDetails(html);
    hasSoftwareSchema = Boolean(
      prefill.categoryNames.length ||
        prefill.platforms.length ||
        prefill.useCases.length ||
        prefill.audience.length ||
        prefill.logo ||
        /"@type"\s*:\s*(?:\[[^\]]*)?"(?:SoftwareApplication|WebApplication|MobileApplication|Product)"/i.test(html),
    );
    seoScore = buildSeoReport(page, robots).score;
  }

  return {
    checkedAt: new Date().toISOString(),
    websiteUrl,
    robotsStatus: robots?.status ?? null,
    robotsAllowsAiSearch,
    robotsBlockedBots: robotsHardBlocked ? ['All (robots.txt returned ' + robots?.status + ')'] : blockedBots,
    llmsStatus: llms?.status ?? null,
    llmsPresent,
    llmsScore: llmsEval?.score ?? 0,
    hasSoftwareSchema,
    seoScore,
  };
}
