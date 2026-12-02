'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { badgeMarkupVariant } from '@/lib/backlinks';
import type { BadgeTheme, BadgeVariant } from '@/lib/launch-badges';

type Result = { found: boolean; followed: boolean; checkedUrl: string; checkedAt: string };

const VARIANTS: { key: BadgeVariant; label: string; width: number }[] = [
  { key: 'listed', label: 'Listed', width: 250 },
  { key: 'rank', label: 'Weekly rank', width: 276 },
  { key: 'rating', label: 'Rating', width: 276 },
  { key: 'ai-ready', label: 'AI-Ready', width: 264 },
];

const THEMES: { key: BadgeTheme; label: string }[] = [
  { key: 'dark', label: 'Dark' },
  { key: 'light', label: 'Light' },
  { key: 'gold', label: 'Gold' },
];

export function ListingBadge({
  name,
  slug,
  origin,
  website,
  required = false,
  reviewCount,
  readinessScore,
}: {
  name: string;
  slug: string;
  origin: string;
  website: string;
  required?: boolean;
  reviewCount?: number;
  readinessScore?: number | null;
}) {
  const [variant, setVariant] = useState<BadgeVariant>('listed');
  const [theme, setTheme] = useState<BadgeTheme>('dark');
  const [copied, setCopied] = useState<'html' | 'md' | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');

  const listing = origin + '/products/' + slug;
  const query =
    variant === 'listed' && theme === 'dark'
      ? ''
      : `?variant=${encodeURIComponent(variant)}&theme=${encodeURIComponent(theme)}`;
  const badge = origin + '/api/badge/' + slug + query;
  const width = VARIANTS.find((v) => v.key === variant)?.width ?? 250;
  const htmlCode = badgeMarkupVariant(name, listing, badge, width, 56);
  const mdCode = `[![${name} on Launchboard](${badge})](${listing})`;

  const ratingLocked = typeof reviewCount === 'number' && reviewCount < 1;
  const aiLocked = typeof readinessScore === 'number' && readinessScore < 85;

  async function copyCode(text: string, kind: 'html' | 'md') {
    setError('');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      toast.success(kind === 'html' ? 'HTML embed code copied' : 'Markdown embed copied');
    } catch {
      setError('Select the embed code below and copy it.');
      toast.error('Could not copy the embed code');
    }
  }

  async function check() {
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const response = await fetch('/api/backlink/' + encodeURIComponent(slug), { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'The website could not be checked.');
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The website could not be checked.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white"
      aria-labelledby="listing-badge-heading"
    >
      <div className="border-b border-gray-100 bg-gray-50/70 p-5 sm:p-7">
        <p className="text-[10px] font-semibold uppercase tracking-[.16em] text-gray-500">
          For the maker · Badge studio
        </p>
        <h2 id="listing-badge-heading" className="mt-2 text-lg font-semibold text-gray-900">
          {required ? 'Add your launch badge' : 'Give your listing a home on your website'}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-gray-600">
          {required
            ? 'Publish this badge or a followed link to your product page on your homepage before your free launch can be approved.'
            : `Your approved listing links directly to ${name}. Customize a verified badge and paste it on your homepage or README.`}
        </p>
      </div>

      <div className="space-y-5 p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Badge variant">
            {VARIANTS.map((v) => {
              const locked = (v.key === 'rating' && ratingLocked) || (v.key === 'ai-ready' && aiLocked);
              return (
                <button
                  key={v.key}
                  type="button"
                  disabled={locked}
                  title={
                    v.key === 'rating' && ratingLocked
                      ? 'Earn at least 1 review to unlock Rating badge'
                      : v.key === 'ai-ready' && aiLocked
                        ? 'Reach 85+ Readiness score to unlock AI-Ready badge'
                        : undefined
                  }
                  onClick={() => setVariant(v.key)}
                  className={
                    variant === v.key
                      ? 'button-primary text-xs'
                      : 'button-secondary text-xs disabled:opacity-45'
                  }
                >
                  {v.label}
                  {locked ? ' (locked)' : ''}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Badge theme">
            {THEMES.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTheme(t.key)}
                className={theme === t.key ? 'button-primary text-xs' : 'button-secondary text-xs'}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <a href={listing} target="_blank" rel="noopener noreferrer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/badge/${encodeURIComponent(slug)}${query}`}
              alt={`${name} on Launchboard`}
              width={width}
              height={56}
            />
          </a>
          <p className="max-w-xs text-xs leading-relaxed text-gray-500">
            Server-verified dynamic SVG. No scripts, tracking pixels or purchase required.
          </p>
        </div>

        <details className="rounded-xl border border-gray-200 p-4">
          <summary className="cursor-pointer text-sm font-medium text-gray-800">
            Embed code (HTML &amp; Markdown)
          </summary>
          <p className="mt-3 text-xs leading-relaxed text-gray-500">
            Paste HTML into your footer, About page or press kit—or Markdown into your GitHub README.
          </p>
          <label className="mt-3 block text-xs font-medium text-gray-700" htmlFor="listing-badge-code">
            Badge HTML
          </label>
          <textarea
            id="listing-badge-code"
            readOnly
            value={htmlCode}
            rows={4}
            className="mt-2 w-full rounded-lg border border-gray-200 bg-gray-50 p-3 font-mono text-xs text-gray-700"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => copyCode(htmlCode, 'html')}
              className="button-secondary"
            >
              {copied === 'html' ? 'Copied HTML' : 'Copy HTML'}
            </button>
            <button
              type="button"
              onClick={() => copyCode(mdCode, 'md')}
              className="button-secondary"
            >
              {copied === 'md' ? 'Copied Markdown' : 'Copy Markdown'}
            </button>
          </div>
        </details>

        <div className="rounded-xl border border-gray-200 p-4">
          <h3 className="text-sm font-semibold text-gray-900">Check your return link</h3>
          <p className="mt-2 break-words text-xs leading-relaxed text-gray-500">
            Checks the HTML returned by {website}. Links added only by JavaScript may not be detected.
          </p>
          <button
            type="button"
            onClick={check}
            disabled={busy}
            className="button-primary mt-3 disabled:opacity-50"
          >
            {busy ? 'Checking website…' : 'Check backlink'}
          </button>
          <div aria-live="polite" className="mt-3 text-sm">
            {error && <p className="text-red-700">{error}</p>}
            {result && (
              <div
                className={`rounded-lg border p-3 ${
                  result.followed
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-amber-200 bg-amber-50 text-amber-900'
                }`}
              >
                <p className="font-medium">
                  {result.followed
                    ? 'Return link found and allows following'
                    : result.found
                      ? 'Return link found with a restrictive link or page directive'
                      : 'No return link found yet'}
                </p>
                <p className="mt-1 text-xs leading-relaxed">
                  {result.found
                    ? 'Source HTML checked. This does not confirm search-engine indexing.'
                    : 'Publish the badge on your listed homepage, then check again.'}
                </p>
                <p className="mt-2 break-words text-xs">Checked: {result.checkedUrl}</p>
              </div>
            )}
          </div>
        </div>

        <p className="text-xs leading-relaxed text-gray-500">
          {required
            ? 'Free launch requirement: publish this badge or a followed link to your product page on your website before approval.'
            : 'The badge is optional. Your listing’s official website link stays available without a return link.'}
        </p>
        {/^http:\/\/localhost/.test(origin) && (
          <p className="text-xs text-amber-800">
            Local preview: deploy with your public domain before sharing this embed code.
          </p>
        )}
      </div>
    </section>
  );
}
