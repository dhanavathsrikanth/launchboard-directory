import { escapeMarkup } from './backlinks';

export const BADGE_VARIANTS = ['listed', 'rank', 'rating', 'ai-ready'] as const;
export type BadgeVariant = (typeof BADGE_VARIANTS)[number];

export const BADGE_THEMES = ['dark', 'light', 'gold'] as const;
export type BadgeTheme = (typeof BADGE_THEMES)[number];

export function isBadgeVariant(value: unknown): value is BadgeVariant {
  return typeof value === 'string' && (BADGE_VARIANTS as readonly string[]).includes(value);
}

export function isBadgeTheme(value: unknown): value is BadgeTheme {
  return typeof value === 'string' && (BADGE_THEMES as readonly string[]).includes(value);
}

export interface BadgeRenderInput {
  name: string;
  variant?: BadgeVariant;
  theme?: BadgeTheme;
  rank?: number;
  launchWeek?: string;
  weekClosed?: boolean;
  hasLaunched?: boolean;
  upvotes?: number;
  reviewCount?: number;
  reviewAvg?: number;
  readinessScore?: number | null;
}

export function resolveBadgeEligibility(input: BadgeRenderInput): BadgeVariant {
  const requested = input.variant ?? 'listed';
  if (requested === 'rating' && !(input.reviewCount && input.reviewCount > 0)) {
    return 'listed';
  }
  if (requested === 'ai-ready' && (input.readinessScore ?? 0) < 85) {
    return 'listed';
  }
  return requested;
}

const THEME_PALETTE: Record<
  BadgeTheme,
  { bg: string; border: string; ink: string; muted: string; accent: string; accentInk: string }
> = {
  dark: {
    bg: '#101828',
    border: '#1f2937',
    ink: '#ffffff',
    muted: '#aeb9cb',
    accent: '#facc15',
    accentInk: '#101828',
  },
  light: {
    bg: '#ffffff',
    border: '#d0d5dd',
    ink: '#101828',
    muted: '#667085',
    accent: '#101828',
    accentInk: '#ffffff',
  },
  gold: {
    bg: '#fffbeb',
    border: '#f59e0b',
    ink: '#451a03',
    muted: '#92400e',
    accent: '#f59e0b',
    accentInk: '#ffffff',
  },
};

function formatWeekShort(launchWeek?: string): string {
  const m = launchWeek?.match(/^(\d{4})-W(\d{1,2})$/i);
  return m ? `Week ${Number(m[2])}, ${m[1]}` : 'Launchboard';
}

export function renderBadgeSvg(input: BadgeRenderInput): {
  svg: string;
  width: number;
  height: number;
  resolvedVariant: BadgeVariant;
} {
  const variant = resolveBadgeEligibility(input);
  const theme = input.theme ?? 'dark';
  const palette = THEME_PALETTE[theme];
  const upvotes = Math.max(0, Math.floor(input.upvotes ?? 0));
  const safeName = escapeMarkup(input.name.slice(0, 40) || 'Product');

  let eyebrow = 'LISTED ON';
  let headline = 'Launchboard';
  let pill = `▲ ${upvotes}`;
  let iconPath = '<path d="M30 17l-9 13h7l-3 9 12-15h-8z" fill="' + palette.accentInk + '"/>';
  let width = 250;

  if (variant === 'rank') {
    const rank = Math.max(1, Math.floor(input.rank ?? 1));
    const weekLabel = formatWeekShort(input.launchWeek);
    if (input.hasLaunched === false) {
      eyebrow = 'SCHEDULED FOR';
      headline = weekLabel;
      pill = 'Soon';
    } else if (rank <= 3) {
      eyebrow = input.weekClosed ? `#${rank} LAUNCH · ${weekLabel.toUpperCase()}` : `LIVE #${rank} · ${weekLabel.toUpperCase()}`;
      headline = 'Launchboard';
      pill = `▲ ${upvotes}`;
      iconPath = `<text x="28" y="34" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="14" fill="${palette.accentInk}">#${rank}</text>`;
      width = 276;
    } else if (rank <= 10) {
      eyebrow = `TOP 10 · ${weekLabel.toUpperCase()}`;
      headline = 'Launchboard';
      pill = `▲ ${upvotes}`;
      width = 264;
    } else {
      eyebrow = `LAUNCHED · ${weekLabel.toUpperCase()}`;
      headline = 'Launchboard';
      pill = `▲ ${upvotes}`;
      width = 264;
    }
  } else if (variant === 'rating') {
    const avg = (input.reviewAvg ?? 5).toFixed(1);
    const count = input.reviewCount ?? 1;
    eyebrow = `RATED ${avg} / 5 (${count} ${count === 1 ? 'REVIEW' : 'REVIEWS'})`;
    headline = 'Launchboard';
    pill = '★ ' + avg;
    iconPath = `<path d="M28 18l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" fill="${palette.accentInk}"/>`;
    width = 276;
  } else if (variant === 'ai-ready') {
    eyebrow = 'AI-READY VERIFIED';
    headline = 'Launchboard';
    pill = `${Math.round(input.readinessScore ?? 85)}/100`;
    width = 264;
  }

  const height = 56;
  const pillX = width - 58;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${safeName} — ${escapeMarkup(eyebrow)} ${escapeMarkup(headline)}">` +
    `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" fill="${palette.bg}" stroke="${palette.border}"/>` +
    `<rect x="12" y="12" width="32" height="32" rx="9" fill="${palette.accent}"/>` +
    iconPath +
    `<text x="54" y="23" fill="${palette.muted}" font-family="Arial,sans-serif" font-size="9.5" font-weight="600" letter-spacing="0.8">${escapeMarkup(eyebrow)}</text>` +
    `<text x="54" y="41" fill="${palette.ink}" font-family="Arial,sans-serif" font-weight="700" font-size="16">${escapeMarkup(headline)}</text>` +
    `<rect x="${pillX}" y="15" width="46" height="26" rx="7" fill="${palette.border}" opacity="0.9"/>` +
    `<text x="${pillX + 23}" y="32" text-anchor="middle" fill="${palette.ink}" font-family="Arial,sans-serif" font-weight="700" font-size="11">${escapeMarkup(pill)}</text>` +
    `</svg>`;

  return { svg, width, height, resolvedVariant: variant };
}
