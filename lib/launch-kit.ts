import { productMarkdown, type PublicProductFacts } from './product-facts';

export interface LaunchProofSummary {
  rank: number;
  finalized: boolean;
  launchWeek: string;
  hasLaunched: boolean;
  readinessScore?: number | null;
}

export interface LaunchKitBundle {
  xSingle: string;
  xThread: string[];
  linkedinPost: string;
  communityBlurb: string;
  pressKitMarkdown: string;
}

function clampPost(text: string, limit = 280): string {
  const clean = text.replace(/\n{3,}/g, '\n\n').trim();
  if (clean.length <= limit) return clean;
  return clean.slice(0, limit - 1).trimEnd() + '…';
}

export function buildLaunchKit(
  facts: PublicProductFacts,
  proof: LaunchProofSummary,
): LaunchKitBundle {
  const rankPhrase =
    proof.hasLaunched && proof.rank > 0 && proof.rank <= 10
      ? proof.finalized
        ? `Finished #${proof.rank} (${proof.launchWeek})`
        : `Currently #${proof.rank} (${proof.launchWeek})`
      : `Live on Launchboard`;

  const pricingPart =
    facts.startingPrice !== null
      ? `${facts.pricingLabel} (from ${facts.startingPrice} ${facts.currency})`
      : facts.pricingLabel;

  const xSingle = clampPost(
    `We launched ${facts.name} on Launchboard: ${facts.tagline}\n\n${facts.useCases.length ? `Built for ${facts.useCases.slice(0, 2).join(' & ')}. ` : ''}${facts.url}`,
    280,
  );

  const p1 = clampPost(
    `1/ We just launched ${facts.name} on Launchboard (${rankPhrase})!\n\n${facts.tagline}\n\n${facts.url}`,
    280,
  );
  const p2 = clampPost(
    `2/ ${facts.problem ? `The problem: ${facts.problem}` : `What it does: ${facts.description}`}`,
    280,
  );
  const p3 = clampPost(
    `3/ ${facts.solution ? `How it works: ${facts.solution}` : facts.useCases.length ? `Key use cases:\n• ${facts.useCases.slice(0, 3).join('\n• ')}` : `Pricing: ${pricingPart}`}`,
    280,
  );
  const p4 = clampPost(
    `4/ ${facts.differentiator ? `${facts.differentiator}\n\n` : ''}Pricing: ${pricingPart}. Try it or leave feedback on our listing: ${facts.url}`,
    280,
  );

  const linkedinParts = [
    `We launched ${facts.name} on Launchboard (${rankPhrase}).`,
    facts.tagline,
    facts.problem ? `Problem we set out to solve:\n${facts.problem}` : '',
    facts.solution ? `What ${facts.name} does:\n${facts.solution}` : facts.description,
    facts.useCases.length ? `Top use cases:\n${facts.useCases.slice(0, 4).map((u) => `- ${u}`).join('\n')}` : '',
    facts.differentiator ? `What makes it different:\n${facts.differentiator}` : '',
    `Pricing: ${pricingPart}${facts.platforms.length ? ` · Platforms: ${facts.platforms.join(', ')}` : ''}`,
    `Explore the listing or share feedback: ${facts.url}`,
  ].filter(Boolean);

  const communityBlurb = [
    `**${facts.name}** — ${facts.tagline}`,
    '',
    facts.description,
    '',
    `- **Pricing:** ${pricingPart}`,
    ...(facts.audience.length ? [`- **Built for:** ${facts.audience.join(', ')}`] : []),
    ...(facts.useCases.length ? [`- **Use cases:** ${facts.useCases.slice(0, 3).join('; ')}`] : []),
    `- **Listing:** ${facts.url}`,
    `- **Website:** ${facts.website}`,
  ].join('\n');

  const pressKitMarkdown = [
    productMarkdown(facts),
    '## Launch Record',
    '',
    `- Launchboard status: ${rankPhrase}`,
    `- Community upvotes: ${facts.upvotes}`,
    `- Reviews: ${facts.reviews}${facts.rating ? ` (${facts.rating}/5)` : ''}`,
    ...(typeof proof.readinessScore === 'number' ? [`- AI & AEO readiness score: ${proof.readinessScore}/100`] : []),
    `- Canonical Markdown twin: ${facts.markdown}`,
    '',
  ].join('\n');

  return {
    xSingle,
    xThread: [p1, p2, p3, p4],
    linkedinPost: linkedinParts.join('\n\n'),
    communityBlurb,
    pressKitMarkdown,
  };
}
