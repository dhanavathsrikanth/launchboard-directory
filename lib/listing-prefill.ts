import type { PricingType } from './site';

export type ListingPrefill = { tags: string[]; platforms: string[]; audience: string[]; useCases: string[]; categoryNames: string[]; pricingType?: PricingType; logo?: string };

// Only take explicit metadata; never turn marketing claims into guessed product facts.
export function structuredListingDetails(html: string, keywords = ''): ListingPrefill {
  const strings = (value: unknown): string[] => (Array.isArray(value) ? value : typeof value === 'string' ? value.split(/[,;]/) : []).filter((value): value is string => typeof value === 'string').map(value => value.trim().slice(0, 100)).filter(Boolean).slice(0, 20);
  const result: ListingPrefill = { tags: strings(keywords), platforms: [], audience: [], useCases: [], categoryNames: [] };
  const records: Record<string, unknown>[] = [];
  function collect(value: unknown, depth = 0) {
    if (depth > 5 || records.length > 100) return;
    if (Array.isArray(value)) { value.slice(0, 100).forEach(item => collect(item, depth + 1)); return; }
    if (!value || typeof value !== 'object') return;
    const record = value as Record<string, unknown>;
    records.push(record);
    if (record['@graph']) collect(record['@graph'], depth + 1);
    if (record.mainEntity) collect(record.mainEntity, depth + 1);
  }
  for (const script of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    if (script[1].length > 100_000) continue;
    try { collect(JSON.parse(script[1])); } catch { /* Broken website metadata is optional. */ }
  }
  const software = records.find(record => strings(record['@type']).some(type => ['SoftwareApplication', 'WebApplication', 'MobileApplication', 'Product'].includes(type)));
  if (software) {
    result.tags = [...new Set([...result.tags, ...strings(software.keywords)])].slice(0, 20);
    result.platforms = strings(software.operatingSystem);
    result.categoryNames = strings(software.applicationCategory);
    result.useCases = strings(software.featureList);
    const audience = software.audience;
    result.audience = strings(typeof audience === 'object' && audience ? (audience as Record<string, unknown>).audienceType : audience);
    if (software.isAccessibleForFree === true) result.pricingType = 'free';
  }
  const logo = software?.logo ?? records.find(record => strings(record['@type']).includes('Organization'))?.logo;
  if (typeof logo === 'string') result.logo = logo;
  else if (logo && typeof logo === 'object' && typeof (logo as Record<string, unknown>).url === 'string') result.logo = (logo as { url: string }).url;
  return result;
}
