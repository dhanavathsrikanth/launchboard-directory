import { isoWeek, shiftWeek, weekKey } from './weeks';

export interface MakerDigestMetrics {
  userId: string;
  makerName: string;
  weekKey: string;
  sinceDay: string;
  untilDay: string;
  approvedProducts: number;
  views: number;
  clicks: number;
  topSurface: string | null;
  topSurfaceClicks: number;
  liveAiRetrievals: number;
  crawlers: number;
  mcpApiReads: number;
  topAiQuery: string | null;
  avgReadinessScore: number | null;
  newReviews: number;
  newComments: number;
  newLiveLinks: number;
  bestRank: { productName: string; rank: number; week: number; year: number } | null;
}

export function currentDigestWeekKey(now = new Date()): string {
  // Weekly digest summarizes the trailing 7 days for the run's ISO week.
  return weekKey(isoWeek(now));
}

export function previousIsoWeekKey(now = new Date()): string {
  return weekKey(shiftWeek(isoWeek(now), -1));
}

export function digestHeadline(m: MakerDigestMetrics): string {
  return `${m.clicks} clicks, ${m.liveAiRetrievals + m.mcpApiReads} AI/MCP reads, ${m.newLiveLinks} new live backlinks (${m.weekKey})`;
}

export function formatMakerDigestEmail(
  m: MakerDigestMetrics,
  siteUrl: string,
): { subject: string; body: string } {
  const base = siteUrl.replace(/\/$/, '');
  const ctr = m.views > 0 ? `${((m.clicks / m.views) * 100).toFixed(1)}%` : '0.0%';
  const aiTotal = m.liveAiRetrievals + m.mcpApiReads;
  const subject = `Launchboard Weekly ROI (${m.weekKey}): ${m.clicks} clicks & ${aiTotal} AI/MCP reads`.replace(
    /[\r\n]+/g,
    ' ',
  );

  const lines: string[] = [
    `Hi ${m.makerName || 'there'},`,
    '',
    `Here is your Launchboard Weekly Maker ROI Digest for ${m.sinceDay} to ${m.untilDay} UTC (${m.approvedProducts} live ${m.approvedProducts === 1 ? 'product' : 'products'}).`,
    '',
    'HUMAN TRAFFIC & ATTRIBUTION (7d)',
    `- Product views: ${m.views}`,
    `- Outbound website clicks: ${m.clicks} (${ctr} CTR)`,
    `- Top converting surface: ${m.topSurface ? `${m.topSurface} (${m.topSurfaceClicks} clicks)` : 'No attributed clicks yet'}`,
    '',
    'AI DISCOVERY & READINESS (7d)',
    `- Live AI retrievals (ChatGPT / Perplexity / Claude): ${m.liveAiRetrievals}`,
    `- MCP & JSON/Markdown agent reads: ${m.mcpApiReads}`,
    `- Indexing crawler fetches: ${m.crawlers}`,
    `- Top agent search query: ${m.topAiQuery ?? 'None matched yet'}`,
    `- Average AI Readiness Score: ${m.avgReadinessScore !== null ? `${m.avgReadinessScore}/100` : 'Run an audit in Analytics'}`,
    '',
    'COMMUNITY, PROOF & DISTRIBUTION (7d)',
    `- New reviews: ${m.newReviews}`,
    `- New discussion comments: ${m.newComments}`,
    `- Newly verified live directory links: ${m.newLiveLinks}`,
  ];

  if (m.bestRank) {
    lines.push(
      `- Latest finalized rank: #${m.bestRank.rank} in Week ${m.bestRank.week}, ${m.bestRank.year} (${m.bestRank.productName})`,
    );
  }

  lines.push(
    '',
    `Open full analytics: ${base}/dashboard/analytics?days=7`,
    `Track backlinks: ${base}/dashboard/directory-submissions`,
    `Manage digest & webhook settings: ${base}/dashboard/settings`,
  );

  return { subject, body: lines.join('\n') };
}
