import Link from 'next/link';
import { ArrowRightLeft, ArrowUpRight } from 'lucide-react';
import { LISTING_LINK_REL } from '@/lib/seo';
import { Icon } from './Icons';
import { VoteButton } from './VoteButton';
import { PRICING_LABEL, PRICING_STYLE, slugifyCategory } from '@/lib/site';
import type { DiscoverySurface } from '@/lib/attribution';
import type { BoardProduct } from '@/lib/db/queries';

/**
 * The first six rows of the board get an accent gradient + amber ring, the
 * rest stay neutral.
 */
const PODIUM: Record<number, string> = {
  1: 'bg-gradient-to-br from-amber-200/35 via-yellow-100/25 to-transparent',
  2: 'bg-gradient-to-br from-slate-200/40 via-slate-100/20 to-transparent',
  3: 'bg-gradient-to-br from-amber-200/30 via-orange-100/20 to-transparent',
  4: 'bg-gradient-to-br from-amber-50/40 via-yellow-50/20 to-transparent',
  5: 'bg-gradient-to-br from-amber-50/40 via-yellow-50/20 to-transparent',
  6: 'bg-gradient-to-br from-amber-50/40 via-yellow-50/20 to-transparent',
};

const PODIUM_BLOBS = new Set([1, 2, 3]);

export function ProductRow({
  product,
  rank,
  isAuthed = false,
  surface,
  context,
}: {
  product: BoardProduct;
  rank: number;
  isAuthed?: boolean;
  surface?: DiscoverySurface;
  context?: string;
}) {
  const podium = product.premiumListing ? PODIUM[rank] : undefined;
  const verified = Boolean(product.premiumListing);
  const hasRating = product.reviewCount > 0 && product.reviewRatingAvg > 0;

  const container = podium
    ? 'group relative overflow-hidden border-b border-gray-200 p-3.5 ring-1 ring-amber-200/50 transition-colors sm:p-4'
    : 'group relative overflow-hidden border-b border-gray-200 p-3.5 transition-colors sm:p-4';

  return (
    <article className={container}>
      {podium ? (
        <>
          <div className={`pointer-events-none absolute inset-0 ${PODIUM[rank]}`} aria-hidden="true" />
          {PODIUM_BLOBS.has(rank) ? (
            <>
              <div
                className="pointer-events-none absolute -right-8 -top-12 h-36 w-36 rounded-full bg-gradient-to-br from-white/50 to-transparent blur-2xl"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute -bottom-0 -left-4 h-24 w-32 rounded-full bg-gradient-to-tr from-white/40 to-transparent opacity-60 blur-xl"
                aria-hidden="true"
              />
            </>
          ) : null}
        </>
      ) : null}

      <div
        className="pointer-events-none absolute inset-0 z-[1] bg-white/0 transition-colors group-hover:bg-white/55"
        aria-hidden="true"
      />

      <div className="relative z-10 flex min-w-0 flex-1 items-center gap-3.5 sm:gap-4">
        {verified ? (
          <div className="hidden w-7 shrink-0 items-center justify-center sm:flex">
            <div className="relative flex items-center justify-center">
              <Icon name="medal" className="h-5 w-5 text-yellow-500" />
              <span className="absolute -bottom-0.5 -right-0.5 flex h-3 w-3 items-center justify-center rounded-full bg-gray-50 text-[8px] font-bold text-yellow-600 shadow-sm ring-1 ring-yellow-200 group-hover:bg-white">
                {rank}
              </span>
            </div>
          </div>
        ) : null}

        <Link
          href={`/products/${product.slug}`}
          className={`relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white ring-1 ring-black/5 transition-transform group-hover:scale-105 ${
            verified ? 'ring-2 ring-amber-300' : ''
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.logoUrl}
            alt={`${product.name} logo`}
            width={56}
            height={56}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        </Link>

        <div className="flex min-w-0 flex-1 flex-col justify-center">
          <div className="flex items-center gap-1.5">
            <h2 className="m-0 min-w-0 truncate text-sm font-medium text-gray-900">
              <a
                href={product.website}
                target="_blank"
                rel={LISTING_LINK_REL}
                data-track="website"
                data-product-slug={product.slug}
                data-surface={surface}
                data-context={context}
                title={`Visit ${product.name} website`}
                className="inline-flex max-w-full items-center gap-1 hover:underline"
              >
                <span className="truncate">{product.name}</span>
                <ArrowUpRight className="h-3 w-3 shrink-0 text-gray-400" aria-hidden="true" />
              </a>
            </h2>
            {verified ? <Icon name="verified" className="h-4 w-4 shrink-0 text-yellow-500" /> : null}
          </div>

          <Link href={`/products/${product.slug}`} className="min-w-0">
            <p className="mt-0.5 line-clamp-1 text-xs leading-relaxed text-gray-500">
              {product.tagline}
            </p>
          </Link>

          <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-gray-500">
            {hasRating ? (
              <Link
                href={`/products/${product.slug}/reviews`}
                className="flex shrink-0 items-center gap-1 transition-colors hover:text-amber-700"
              >
                <Icon name="star" className="h-4 w-4 shrink-0 text-amber-500" />
                {product.reviewRatingAvg.toFixed(1)} · {product.reviewCount}
              </Link>
            ) : (
              <Link
                aria-label={`Write a review of ${product.name}`}
                href={`/products/${product.slug}/reviews#write`}
                className="flex shrink-0 items-center gap-1 transition-colors hover:text-amber-700"
              >
                <Icon name="starOutline" className="h-4 w-4 shrink-0" />
                Review
              </Link>
            )}

            <Link
              href={`/products?pricing=${product.pricingType}`}
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${PRICING_STYLE[product.pricingType]}`}
            >
              {PRICING_LABEL[product.pricingType]}
            </Link>

            {product.categories.length ? (
              <span className="flex min-w-0 shrink items-center gap-1">
                <Icon name="tag" className="h-4 w-4 shrink-0" />
                <span className="min-w-0 truncate">
                  {product.categories.map((category, i) => (
                    <span key={category}>
                      {i > 0 ? ', ' : ''}
                      <Link
                        href={`/categories/${product.categorySlugs[i] ?? slugifyCategory(category)}`}
                        className="transition-colors hover:text-gray-700 hover:underline"
                      >
                        {category}
                      </Link>
                    </span>
                  ))}
                </span>
              </span>
            ) : null}

            <Link
              href={`/compare?a=${encodeURIComponent(product.slug)}`}
              className="hidden shrink-0 items-center gap-1 text-[11px] text-gray-400 transition-colors hover:text-gray-700 sm:inline-flex"
            >
              <ArrowRightLeft className="h-3 w-3 shrink-0" aria-hidden="true" />
              Compare
            </Link>
          </div>
        </div>

        <div className="ml-3 shrink-0">
          <VoteButton
            launchWeek={product.launchWeek}
            launchId={product.launchId}
            initial={product.upvotes}
            hasVoted={product.hasVoted}
            isAuthed={isAuthed}
            slug={product.slug}
            label={product.name}
          />
        </div>
      </div>
    </article>
  );
}
