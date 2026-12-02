import { softwareSchema, type PublicProductFacts } from './product-facts';
import { jsonLd } from './seo';

export function generateLlmsSnippet(facts: PublicProductFacts): string {
  const lines = [
    `# ${facts.name}`,
    '',
    `> ${facts.tagline}`,
    '',
    facts.description,
    '',
    '## Product Facts',
    '',
    `- Website: ${facts.website}`,
    `- Pricing: ${facts.pricingLabel}${facts.startingPrice !== null ? ` (from ${facts.startingPrice} ${facts.currency})` : ''}`,
    ...(facts.categories.length ? [`- Categories: ${facts.categories.join(', ')}`] : []),
    ...(facts.platforms.length ? [`- Platforms: ${facts.platforms.join(', ')}`] : []),
    ...(facts.audience.length ? [`- Built for: ${facts.audience.join(', ')}`] : []),
    ...(facts.useCases.length ? [`- Use cases: ${facts.useCases.join('; ')}`] : []),
    '',
    '## Machine-Readable Profile',
    '',
    `- [Launchboard Listing](${facts.url})`,
    `- [Canonical Markdown Twin](${facts.markdown})`,
    '',
  ];
  return lines.join('\n');
}

export function generateJsonLdSnippet(facts: PublicProductFacts): string {
  return `<script type="application/ld+json">\n${jsonLd(softwareSchema(facts))}\n</script>`;
}

export function generateRobotsSnippet(): string {
  return [
    '# Allow AI search retrievers while keeping your crawl policy explicit',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    '',
    'User-agent: ChatGPT-User',
    'Allow: /',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    '',
    'User-agent: ClaudeBot',
    'Allow: /',
    '',
    'User-agent: *',
    'Allow: /',
  ].join('\n');
}
