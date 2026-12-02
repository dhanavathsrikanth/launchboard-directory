import {publicSiteConfig} from './site-config';
/**
 * Site-wide configuration and shared presentation constants.
 *
 * Rename the product here once — every route, metadata block and nav item
 * reads from this object.
 */

export type PricingType = 'free' | 'freemium' | 'paid' | 'open_source';

const siteConfig=publicSiteConfig({NEXT_PUBLIC_SITE_URL:process.env.NEXT_PUBLIC_SITE_URL,SITE_INDEXING:process.env.SITE_INDEXING,VERCEL_ENV:process.env.VERCEL_ENV,NODE_ENV:process.env.NODE_ENV});

export const SITE = {
  name: 'Launchboard',
  tagline: 'Launch your product. Rank on Google & AI.',
  description:
    'A weekly launch board for indie makers. Ship a product, collect upvotes, and get an indexable dofollow product page that Google and AI assistants can cite.',
  url: siteConfig.url,
  indexable: siteConfig.indexable,
  email: 'hello@launchboard.dev',
  founder: 'Launchboard',
  founded: '2026-01-01',
} as const;

export const PRICING_LABEL: Record<PricingType, string> = {
  free: 'Free',
  freemium: 'Freemium',
  paid: 'Paid',
  open_source: 'Open source',
};

export const PRICING_STYLE: Record<PricingType, string> = {
  free: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  freemium: 'bg-sky-50 text-sky-700 ring-sky-200',
  paid: 'bg-amber-50 text-amber-700 ring-amber-200',
  open_source: 'bg-violet-50 text-violet-700 ring-violet-200',
};

export function slugifyCategory(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

/** Turn "SkyLab Pro" into "skylab-pro", guaranteeing a usable slug. */
export function slugifyProduct(name: string): string {
  const base = slugifyCategory(name);
  return base.length >= 2 ? base : `product-${Math.random().toString(36).slice(2, 7)}`;
}

/* -------------------------------------------------------------------------- */
/* Navigation                                                                  */
/* -------------------------------------------------------------------------- */

export type NavLink = { label: string; href: string; external?: boolean };
export type NavGroup = { title: string; links: NavLink[] };

export const SIDEBAR_NAV: NavGroup[] = [
  {
    title: 'Explore',
    links: [
      { label: 'Home', href: '/' },
      { label: 'All products', href: '/products' },
      { label: 'Compare', href: '/compare' },
      { label: 'Newsletter', href: '/newsletter' },
      { label: 'Directories', href: '/directories' },
      { label: 'Pricing', href: '/pricing' },
    ],
  },
  {
    title: 'Your workspace',
    links: [
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Products', href: '/dashboard/products' },
      { label: 'Directory submissions', href: '/dashboard/directory-submissions' },
      { label: 'Analytics', href: '/dashboard/analytics' },
      { label: 'Streaks', href: '/dashboard/streaks' },
      { label: 'Profile', href: '/dashboard/profile' },
      { label: 'Settings', href: '/dashboard/settings' },
    ],
  },
];

export const FOOTER_COLUMNS: NavGroup[] = [
  {
    title: 'Browse',
    links: [
      { label: 'This week', href: '/' },
      { label: 'All products', href: '/products' },
      { label: 'Compare products', href: '/compare' },
      { label: 'Curated Newsletter', href: '/newsletter' },
      { label: 'Categories', href: '/categories' },
    ],
  },
  {
    title: 'Makers',
    links: [
      { label: 'Submit a launch', href: '/dashboard/products/new' },
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Pricing', href: '/pricing' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '/about' },
      { label: 'Listing policy', href: '/listing-policy' },
      { label: 'llms.txt', href: '/llms.txt' },
      { label: 'OpenAPI', href: '/openapi.json' },
    ],
  },
];

export const LEGAL_LINKS: NavLink[] = [
  { label: 'Terms of Service', href: '/terms' },
  { label: 'Privacy Policy', href: '/privacy' },
];

/* -------------------------------------------------------------------------- */
/* "Featured on" badge marquee                                                 */
/* -------------------------------------------------------------------------- */

export type Badge = {
  href: string;
  label: string;
  image: string;
  width: number;
  height: number;
};

/** Fill this in once you have badges from directories you have been listed on. */
export const FEATURED_BADGES: Badge[] = [];
