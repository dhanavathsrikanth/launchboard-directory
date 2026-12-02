import type { PublicProductFacts } from './product-facts';

export type ReadinessPillarId =
  | 'identity'
  | 'narrative'
  | 'taxonomies'
  | 'commercial_trust'
  | 'onsite_bridge';

export interface ReadinessCheck {
  id: string;
  pillar: ReadinessPillarId;
  label: string;
  points: number;
  maxPoints: number;
  pass: boolean;
  detail: string;
  fix: string;
  fieldAnchor?: string;
}

export interface OnsiteAeoResult {
  checkedAt: string;
  websiteUrl: string;
  robotsStatus: number | null;
  robotsAllowsAiSearch: boolean;
  robotsBlockedBots: string[];
  llmsStatus: number | null;
  llmsPresent: boolean;
  llmsScore: number;
  hasSoftwareSchema: boolean;
  seoScore: number | null;
}

export interface ReadinessReport {
  listingScore: number;
  onsiteScore: number;
  totalScore: number;
  grade: 'ai-ready' | 'good' | 'needs-work';
  gradeLabel: string;
  checks: ReadinessCheck[];
  topFixes: ReadinessCheck[];
  pillarScores: Record<ReadinessPillarId, { score: number; max: number; label: string }>;
}

export interface ReadinessInput {
  name: string;
  tagline: string;
  description: string;
  logoUrl?: string | null;
  website?: string | null;
  pricingType: string;
  startingPrice?: number | null;
  currency?: string | null;
  categoriesCount: number;
  platforms: string[];
  audience: string[];
  useCases: string[];
  tags: string[];
  tech: string[];
  alternatives: string[];
  problem?: string;
  solution?: string;
  unique?: string;
  screenshotsCount: number;
  hasVideo: boolean;
  reviewsCount: number;
  makerProfilePercent?: number;
  badgeValid?: boolean;
}

function cleanArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((v): v is string => typeof v === 'string' && Boolean(v.trim())).map((v) => v.trim())
    : [];
}

export function readinessInputFromFacts(
  facts: PublicProductFacts,
  extra: Record<string, unknown>,
  opts: { makerProfilePercent?: number } = {},
): ReadinessInput {
  return {
    name: facts.name,
    tagline: facts.tagline,
    description: facts.description === facts.tagline ? '' : facts.description,
    logoUrl: facts.logoUrl,
    website: facts.website,
    pricingType: facts.pricing,
    startingPrice: facts.startingPrice,
    currency: facts.currency,
    categoriesCount: facts.categories.length,
    platforms: facts.platforms,
    audience: facts.audience,
    useCases: facts.useCases,
    tags: facts.tags,
    tech: facts.tech,
    alternatives: facts.alternatives,
    problem: facts.problem,
    solution: facts.solution,
    unique: facts.differentiator,
    screenshotsCount: facts.screenshots.length,
    hasVideo: typeof extra.video === 'string' && /^https?:\/\//i.test(extra.video),
    reviewsCount: facts.reviews,
    makerProfilePercent: opts.makerProfilePercent ?? 0,
    badgeValid: extra.badgeValid === true,
  };
}

export function readinessInputFromProductRow(
  product: {
    name: string;
    tagline: string;
    description: string | null;
    logoUrl: string | null;
    website: string;
    pricingType: string;
    reviewCount?: number;
  },
  extra: Record<string, unknown>,
  categoriesCount: number,
  makerProfilePercent = 0,
): ReadinessInput {
  const rawPrice = extra.startingPrice;
  const startingPrice =
    typeof rawPrice === 'number' && Number.isFinite(rawPrice) && rawPrice >= 0 ? rawPrice : null;
  const currency = typeof extra.currency === 'string' ? extra.currency : null;
  return {
    name: product.name,
    tagline: product.tagline,
    description: product.description ?? '',
    logoUrl: product.logoUrl,
    website: product.website,
    pricingType: product.pricingType,
    startingPrice,
    currency,
    categoriesCount,
    platforms: cleanArray(extra.platforms),
    audience: cleanArray(extra.audience),
    useCases: cleanArray(extra.useCases),
    tags: cleanArray(extra.tags),
    tech: cleanArray(extra.tech),
    alternatives: cleanArray(extra.alternatives),
    problem: typeof extra.problem === 'string' ? extra.problem : '',
    solution: typeof extra.solution === 'string' ? extra.solution : '',
    unique: typeof extra.unique === 'string' ? extra.unique : '',
    screenshotsCount: cleanArray(extra.screenshots).length,
    hasVideo: typeof extra.video === 'string' && /^https?:\/\//i.test(extra.video),
    reviewsCount: product.reviewCount ?? 0,
    makerProfilePercent,
    badgeValid: extra.badgeValid === true,
  };
}

export function scoreProductReadiness(
  input: ReadinessInput,
  onsite: OnsiteAeoResult | null = null,
): ReadinessReport {
  const name = input.name.trim();
  const tagline = input.tagline.trim();
  const description = input.description.trim();
  const problem = (input.problem ?? '').trim();
  const solution = (input.solution ?? '').trim();
  const unique = (input.unique ?? '').trim();
  const hasRealLogo = Boolean(input.logoUrl && !input.logoUrl.startsWith('data:image/svg+xml'));

  const taglineOk = tagline.length >= 15 && tagline.toLowerCase() !== name.toLowerCase();
  const descPoints = description.length >= 400 ? 10 : description.length >= 200 ? 5 : 0;
  const catPoints = input.categoriesCount >= 1 ? 3 : 0;
  const logoPoints = hasRealLogo ? 2 : 0;

  const problemOk = problem.length >= 60;
  const solutionOk = solution.length >= 60;
  const uniqueOk = unique.length >= 50;

  const useCasePoints = input.useCases.length >= 3 ? 8 : input.useCases.length >= 1 ? 4 : 0;
  const audiencePoints = input.audience.length >= 2 ? 5 : input.audience.length >= 1 ? 2 : 0;
  const altPoints = input.alternatives.length >= 2 ? 6 : input.alternatives.length >= 1 ? 3 : 0;
  const platformPoints = input.platforms.length >= 1 ? 3 : 0;
  const stackPoints = input.tags.length + input.tech.length >= 3 ? 3 : 0;

  const isExplicitFree = input.pricingType === 'free' || input.pricingType === 'open_source';
  const hasPaidOffer =
    input.startingPrice !== null &&
    input.startingPrice !== undefined &&
    Number.isFinite(input.startingPrice) &&
    input.startingPrice >= 0 &&
    /^[A-Z]{3}$/.test(input.currency ?? '');
  const pricingOk = isExplicitFree || hasPaidOffer;
  const screenshotPoints = input.screenshotsCount >= 2 ? 4 : input.screenshotsCount >= 1 ? 2 : 0;
  const videoPoints = input.hasVideo ? 2 : 0;
  const profileOk = (input.makerProfilePercent ?? 0) >= 80;
  const hasReview = input.reviewsCount >= 1;

  const robotsOk = Boolean(onsite?.robotsAllowsAiSearch);
  const llmsOk = Boolean(onsite?.llmsPresent);
  const schemaOk = Boolean(onsite?.hasSoftwareSchema);
  const badgeOk = Boolean(input.badgeValid);

  const checks: ReadinessCheck[] = [
    {
      id: 'tagline-quality',
      pillar: 'identity',
      label: 'Specific positioning tagline',
      points: taglineOk ? 5 : 0,
      maxPoints: 5,
      pass: taglineOk,
      detail: taglineOk ? `${tagline.length} characters.` : 'Tagline is too short or repeats the product name.',
      fix: 'Write a 15–80 character tagline explaining what the product does.',
      fieldAnchor: 'tagline',
    },
    {
      id: 'description-depth',
      pillar: 'identity',
      label: 'Substantive product description',
      points: descPoints,
      maxPoints: 10,
      pass: descPoints === 10,
      detail: `${description.length} characters (400+ recommended for full answer extraction).`,
      fix: 'Expand your description to 400+ characters covering core workflows, capabilities, and boundaries.',
      fieldAnchor: 'description',
    },
    {
      id: 'category-and-logo',
      pillar: 'identity',
      label: 'Category & crisp logo',
      points: catPoints + logoPoints,
      maxPoints: 5,
      pass: catPoints + logoPoints === 5,
      detail: `${input.categoriesCount} categories · ${hasRealLogo ? 'Custom logo attached' : 'Logo missing'}.`,
      fix: 'Select at least 1 category and upload a PNG/JPEG/WebP logo.',
      fieldAnchor: 'categories',
    },
    {
      id: 'problem-statement',
      pillar: 'narrative',
      label: 'Clear problem statement',
      points: problemOk ? 7 : 0,
      maxPoints: 7,
      pass: problemOk,
      detail: problemOk ? 'Problem section populated.' : 'Missing or under 60 characters.',
      fix: 'Describe the specific workflow pain your product solves (60+ chars) so AI matches problem queries.',
      fieldAnchor: 'problem',
    },
    {
      id: 'solution-statement',
      pillar: 'narrative',
      label: 'Concrete solution overview',
      points: solutionOk ? 7 : 0,
      maxPoints: 7,
      pass: solutionOk,
      detail: solutionOk ? 'Solution section populated.' : 'Missing or under 60 characters.',
      fix: 'Explain how your product solves the problem in concrete terms (60+ chars).',
      fieldAnchor: 'solution',
    },
    {
      id: 'differentiator',
      pillar: 'narrative',
      label: 'Key differentiator',
      points: uniqueOk ? 6 : 0,
      maxPoints: 6,
      pass: uniqueOk,
      detail: uniqueOk ? 'Differentiator provided.' : 'Missing or under 50 characters.',
      fix: 'Explain what makes your product different (50+ chars) for "Why choose X?" answers.',
      fieldAnchor: 'unique',
    },
    {
      id: 'use-cases',
      pillar: 'taxonomies',
      label: 'Structured use cases (featureList)',
      points: useCasePoints,
      maxPoints: 8,
      pass: useCasePoints === 8,
      detail: `${input.useCases.length} use case${input.useCases.length === 1 ? '' : 's'} listed (3+ recommended).`,
      fix: 'Add at least 3 concrete use cases—these feed Schema.org featureList and FAQ answers.',
      fieldAnchor: 'useCases',
    },
    {
      id: 'audience',
      pillar: 'taxonomies',
      label: 'Target audience roles',
      points: audiencePoints,
      maxPoints: 5,
      pass: audiencePoints === 5,
      detail: `${input.audience.length} audience segment${input.audience.length === 1 ? '' : 's'} listed (2+ recommended).`,
      fix: 'Add 2+ specific buyer or user roles (e.g. "Indie founders, DevOps teams").',
      fieldAnchor: 'audience',
    },
    {
      id: 'alternatives',
      pillar: 'taxonomies',
      label: 'Alternatives mapping',
      points: altPoints,
      maxPoints: 6,
      pass: altPoints === 6,
      detail: `${input.alternatives.length} alternative${input.alternatives.length === 1 ? '' : 's'} listed (2+ recommended).`,
      fix: 'List 2+ comparable tools so your product surfaces on /alternatives and "X vs Y" comparisons.',
      fieldAnchor: 'alternatives',
    },
    {
      id: 'platforms-and-stack',
      pillar: 'taxonomies',
      label: 'Platforms, tags & tech stack',
      points: platformPoints + stackPoints,
      maxPoints: 6,
      pass: platformPoints + stackPoints === 6,
      detail: `${input.platforms.length} platforms · ${input.tags.length + input.tech.length} tags/tech.`,
      fix: 'Add at least 1 supported platform (e.g. Web, API, macOS) and 3+ tags or tech items.',
      fieldAnchor: 'platforms',
    },
    {
      id: 'pricing-clarity',
      pillar: 'commercial_trust',
      label: 'Machine-readable pricing offer',
      points: pricingOk ? 7 : 0,
      maxPoints: 7,
      pass: pricingOk,
      detail: pricingOk
        ? isExplicitFree
          ? 'Free / Open-source Offer schema active.'
          : `Starting at ${input.startingPrice} ${input.currency} in Offer schema.`
        : 'Paid/freemium product has no numeric starting price.',
      fix: 'Set a starting price and 3-letter currency code (e.g. USD) so SoftwareApplication Offer JSON-LD emits.',
      fieldAnchor: 'startingPrice',
    },
    {
      id: 'visual-proof',
      pillar: 'commercial_trust',
      label: 'Screenshots & demo video',
      points: screenshotPoints + videoPoints,
      maxPoints: 6,
      pass: screenshotPoints + videoPoints === 6,
      detail: `${input.screenshotsCount} screenshots · ${input.hasVideo ? 'Demo video linked' : 'No demo video'}.`,
      fix: 'Upload 2+ product screenshots and add a demo video URL.',
      fieldAnchor: 'screenshots',
    },
    {
      id: 'trust-signals',
      pillar: 'commercial_trust',
      label: 'Maker profile & community reviews',
      points: (profileOk ? 3 : 0) + (hasReview ? 4 : 0),
      maxPoints: 7,
      pass: profileOk && hasReview,
      detail: `Maker profile ${input.makerProfilePercent ?? 0}% · ${input.reviewsCount} visible review${input.reviewsCount === 1 ? '' : 's'}.`,
      fix: !profileOk
        ? 'Complete your maker profile (80%+) and invite an early user to leave an honest review.'
        : 'Invite an authentic user review to unlock AggregateRating JSON-LD.',
    },
    {
      id: 'onsite-robots-ai',
      pillar: 'onsite_bridge',
      label: 'Website robots.txt allows AI search bots',
      points: robotsOk ? 5 : 0,
      maxPoints: 5,
      pass: robotsOk,
      detail: onsite
        ? robotsOk
          ? 'OAI-SearchBot, PerplexityBot, and ClaudeBot are allowed.'
          : `Blocked for: ${onsite.robotsBlockedBots.join(', ') || 'AI bots / unreachable'}.`
        : 'Not checked yet. Run the Website AEO Check to test your domain.',
      fix: 'Allow OAI-SearchBot, PerplexityBot, and ClaudeBot in your domain robots.txt.',
    },
    {
      id: 'onsite-llms-txt',
      pillar: 'onsite_bridge',
      label: 'Website publishes /llms.txt',
      points: llmsOk ? 4 : 0,
      maxPoints: 4,
      pass: llmsOk,
      detail: onsite
        ? llmsOk
          ? `Valid /llms.txt detected (structure score ${onsite.llmsScore}%).`
          : `No valid /llms.txt found (HTTP ${onsite.llmsStatus ?? 0}).`
        : 'Not checked yet.',
      fix: 'Publish the generated /llms.txt snippet at the root of your website.',
    },
    {
      id: 'onsite-schema',
      pillar: 'onsite_bridge',
      label: 'Website SoftwareApplication JSON-LD',
      points: schemaOk ? 4 : 0,
      maxPoints: 4,
      pass: schemaOk,
      detail: onsite
        ? schemaOk
          ? 'Structured SoftwareApplication/Product JSON-LD found on homepage.'
          : 'No SoftwareApplication/Product JSON-LD found on homepage.'
        : 'Not checked yet.',
      fix: 'Paste the generated JSON-LD snippet into your homepage <head>.',
    },
    {
      id: 'onsite-return-link',
      pillar: 'onsite_bridge',
      label: 'Verified Launchboard return link',
      points: badgeOk ? 2 : 0,
      maxPoints: 2,
      pass: badgeOk,
      detail: badgeOk ? 'Followed return link verified on homepage.' : 'No verified followed return link recorded yet.',
      fix: 'Publish your Launchboard badge on your homepage and run Check backlink.',
    },
  ];

  const sumPillar = (pillar: ReadinessPillarId) => {
    const group = checks.filter((c) => c.pillar === pillar);
    return {
      score: group.reduce((s, c) => s + c.points, 0),
      max: group.reduce((s, c) => s + c.maxPoints, 0),
    };
  };

  const pillarScores: ReadinessReport['pillarScores'] = {
    identity: { ...sumPillar('identity'), label: 'Core Identity' },
    narrative: { ...sumPillar('narrative'), label: 'Answer Narrative' },
    taxonomies: { ...sumPillar('taxonomies'), label: 'Structured Taxonomies' },
    commercial_trust: { ...sumPillar('commercial_trust'), label: 'Commercial & Proof' },
    onsite_bridge: { ...sumPillar('onsite_bridge'), label: 'Own-Site AEO Bridge' },
  };

  const listingScore =
    pillarScores.identity.score +
    pillarScores.narrative.score +
    pillarScores.taxonomies.score +
    pillarScores.commercial_trust.score;
  const onsiteScore = pillarScores.onsite_bridge.score;
  const totalScore = listingScore + onsiteScore;

  const grade: ReadinessReport['grade'] =
    totalScore >= 85 ? 'ai-ready' : totalScore >= 65 ? 'good' : 'needs-work';
  const gradeLabel =
    grade === 'ai-ready'
      ? 'AI-Ready'
      : grade === 'good'
        ? 'Good, gaps remaining'
        : 'Low visibility risk';

  const topFixes = [...checks]
    .filter((c) => c.points < c.maxPoints)
    .sort((a, b) => (b.maxPoints - b.points) - (a.maxPoints - a.points))
    .slice(0, 5);

  return {
    listingScore,
    onsiteScore,
    totalScore,
    grade,
    gradeLabel,
    checks,
    topFixes,
    pillarScores,
  };
}

export interface AiPreviewItem {
  question: string;
  answer: string;
  status: 'complete' | 'partial' | 'missing';
}

export function synthesizeAiPreview(facts: PublicProductFacts): AiPreviewItem[] {
  const hasStartingPrice = facts.startingPrice !== null;
  const pricingAnswer =
    facts.pricing === 'free' || facts.pricing === 'open_source'
      ? `${facts.name} is ${facts.pricingLabel} (${facts.website}).`
      : hasStartingPrice
        ? `${facts.name} uses a ${facts.pricingLabel} model starting at ${facts.startingPrice} ${facts.currency}.`
        : `${facts.name} is listed as ${facts.pricingLabel}, but no starting price was provided—AI assistants will tell users pricing is unknown.`;

  return [
    {
      question: `What does ${facts.name} do?`,
      answer: facts.description.length >= 120
        ? facts.description
        : `${facts.description} (Short description — add problem/solution details for richer AI answers.)`,
      status: facts.description.length >= 200 ? 'complete' : 'partial',
    },
    {
      question: `What does ${facts.name} cost?`,
      answer: pricingAnswer,
      status: facts.pricing === 'free' || facts.pricing === 'open_source' || hasStartingPrice ? 'complete' : 'missing',
    },
    {
      question: `Who is ${facts.name} built for, and what are the top use cases?`,
      answer:
        facts.audience.length || facts.useCases.length
          ? `${facts.audience.length ? `Built for: ${facts.audience.join(', ')}. ` : ''}${facts.useCases.length ? `Use cases: ${facts.useCases.join('; ')}.` : ''}`.trim()
          : 'No audience or use cases listed—AI agents cannot match role-based or workflow prompts.',
      status: facts.audience.length >= 2 && facts.useCases.length >= 3 ? 'complete' : facts.audience.length || facts.useCases.length ? 'partial' : 'missing',
    },
    {
      question: `What is ${facts.name} an alternative to, and why choose it?`,
      answer:
        facts.alternatives.length || facts.differentiator
          ? `${facts.alternatives.length ? `Alternative to: ${facts.alternatives.join(', ')}. ` : ''}${facts.differentiator || ''}`.trim()
          : 'No alternatives or differentiator provided—AI comparison queries may omit this product.',
      status: facts.alternatives.length >= 2 && facts.differentiator ? 'complete' : facts.alternatives.length || facts.differentiator ? 'partial' : 'missing',
    },
  ];
}
