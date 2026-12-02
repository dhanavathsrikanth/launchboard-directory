export const DISCOVERY_SURFACES = [
  'weekly_board',
  'product_hero',
  'category_hub',
  'catalog_search',
  'alternatives_hub',
  'compare_page',
  'taxonomy_hub',
  'related_rail',
  'right_rail',
  'direct_or_external',
] as const;

export type DiscoverySurface = (typeof DISCOVERY_SURFACES)[number];

export const SURFACE_LABELS: Record<DiscoverySurface, string> = {
  weekly_board: 'Weekly leaderboard',
  product_hero: 'Product page CTA',
  category_hub: 'Category directory',
  catalog_search: 'Catalog & search',
  alternatives_hub: 'Alternatives pages',
  compare_page: 'Head-to-head compare',
  taxonomy_hub: 'Tags, tech & platforms',
  related_rail: 'Related products',
  right_rail: 'Sidebar highlights',
  direct_or_external: 'Direct & external links',
};

export function isDiscoverySurface(value: unknown): value is DiscoverySurface {
  return typeof value === 'string' && (DISCOVERY_SURFACES as readonly string[]).includes(value);
}

export function sanitizeContext(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9:_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function sanitizeUtmToken(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function readUtmConfig(extra: Record<string, unknown> | undefined | null): {
  utmEnabled: boolean;
  utmSource: string;
  utmCampaign: string;
} {
  return {
    utmEnabled: extra?.utmEnabled !== false,
    utmSource: sanitizeUtmToken(extra?.utmSource) || 'launchboard',
    utmCampaign: sanitizeUtmToken(extra?.utmCampaign),
  };
}

export function buildAttributedUrl(
  rawUrl: string,
  opts: {
    surface: DiscoverySurface;
    slug: string;
    context?: string;
    utmEnabled?: boolean;
    utmSource?: string;
    utmCampaign?: string;
  },
): string {
  if (opts.utmEnabled === false) return rawUrl;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return rawUrl;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return rawUrl;
  }

  const source = sanitizeUtmToken(opts.utmSource) || 'launchboard';
  const contextClean = sanitizeContext(opts.context);
  const campaign =
    sanitizeUtmToken(opts.utmCampaign) ||
    (opts.surface === 'compare_page' && contextClean ? contextClean : sanitizeUtmToken(opts.slug)) ||
    'launchboard';

  if (!parsed.searchParams.has('utm_source')) {
    parsed.searchParams.set('utm_source', source);
  }
  if (!parsed.searchParams.has('utm_medium')) {
    parsed.searchParams.set('utm_medium', opts.surface);
  }
  if (!parsed.searchParams.has('utm_campaign')) {
    parsed.searchParams.set('utm_campaign', campaign);
  }
  if (contextClean && contextClean !== campaign && !parsed.searchParams.has('utm_content')) {
    parsed.searchParams.set('utm_content', contextClean.slice(0, 60));
  }
  return parsed.toString();
}

function normalizeHostname(host: string): string {
  return host.toLowerCase().replace(/^www\./, '');
}

export function surfaceFromPathname(pathname: string): {
  surface: DiscoverySurface;
  context: string;
  comparePair?: [string, string];
} {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { surface: 'weekly_board', context: 'home' };

  const weekMatch = /^\/week\/(\d{4})\/(\d{1,2})$/.exec(clean);
  if (weekMatch) return { surface: 'weekly_board', context: `${weekMatch[1]}-w${weekMatch[2]}` };

  const catMatch = /^\/categories\/([^/]+)$/.exec(clean);
  if (catMatch) return { surface: 'category_hub', context: sanitizeContext(catMatch[1]) };

  const altMatch = /^\/alternatives\/([^/]+)$/.exec(clean);
  if (altMatch) return { surface: 'alternatives_hub', context: sanitizeContext(altMatch[1]) };

  const cmpMatch = /^\/compare\/([^/]+)-vs-([^/]+)$/.exec(clean);
  if (cmpMatch) {
    const a = sanitizeContext(cmpMatch[1]);
    const b = sanitizeContext(cmpMatch[2]);
    return {
      surface: 'compare_page',
      context: `${a}-vs-${b}`,
      comparePair: [a, b],
    };
  }

  if (clean === '/products' || clean === '/top' || clean === '/recent' || clean === '/upcoming') {
    return { surface: 'catalog_search', context: clean.slice(1) };
  }

  if (/^\/(tags|tech|platform|makers|country)\b/.test(clean)) {
    const seg = clean.split('/').filter(Boolean);
    return { surface: 'taxonomy_hub', context: sanitizeContext(seg.slice(0, 2).join(':')) };
  }

  const prodMatch = /^\/products\/([^/]+)$/.exec(clean);
  if (prodMatch) return { surface: 'related_rail', context: sanitizeContext(prodMatch[1]) };

  return { surface: 'direct_or_external', context: '' };
}

export function classifyEntrySurface({
  referrer,
  search = '',
  website = '',
  currentOrigin = '',
  currentSlug = '',
}: {
  referrer: string;
  search?: string;
  website?: string;
  currentOrigin?: string;
  currentSlug?: string;
}): {
  surface: DiscoverySurface;
  context: string;
  isBadgeReferral: boolean;
  comparePair?: [string, string];
} {
  const params = new URLSearchParams(search);
  const via = (params.get('via') ?? params.get('utm_medium') ?? '').toLowerCase();
  const fromParam = (params.get('from') ?? '').toLowerCase();

  if (via === 'badge') {
    return { surface: 'direct_or_external', context: 'badge', isBadgeReferral: true };
  }
  if (fromParam === 'right_rail') {
    return { surface: 'right_rail', context: 'sidebar', isBadgeReferral: false };
  }

  if (referrer) {
    try {
      const refUrl = new URL(referrer);
      if (website) {
        const siteHost = normalizeHostname(new URL(website).hostname);
        if (siteHost && normalizeHostname(refUrl.hostname) === siteHost) {
          return { surface: 'direct_or_external', context: 'badge', isBadgeReferral: true };
        }
      }
      if (currentOrigin && refUrl.origin === currentOrigin) {
        const parsed = surfaceFromPathname(refUrl.pathname);
        if (parsed.surface === 'related_rail' && parsed.context === sanitizeContext(currentSlug)) {
          return { surface: 'product_hero', context: 'self', isBadgeReferral: false };
        }
        return { ...parsed, isBadgeReferral: false };
      }
    } catch {
      // Malformed referrer falls back safely.
    }
  }

  return { surface: 'direct_or_external', context: '', isBadgeReferral: false };
}
