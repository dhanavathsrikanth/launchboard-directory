import Link from 'next/link';
import { ArrowUpRight, BadgeCheck, Medal, MessageCircle, Star, Tags, Rocket } from 'lucide-react';
import { VoteButton } from './VoteButton';
import { WeekTrack } from './WeekTrack';
import { WeekResetCountdown } from './WeekResetCountdown';
import type { BoardProduct } from '@/lib/db/queries';
import { isoWeek, isWeekClosed, shiftWeek, weekPath, weekRange, weekStart, weekLongLabel, type Week } from '@/lib/weeks';
import { PRICING_LABEL, PRICING_STYLE } from '@/lib/site';
import { LISTING_LINK_REL } from '@/lib/seo';
import styles from './HomeLeaderboard.module.css';

export function HomeLeaderboard({
  week,
  products,
  isAuthed,
  categories = [],
}: {
  week: Week;
  products: BoardProduct[];
  isAuthed: boolean;
  categories?: { name: string; slug: string }[];
}) {
  const today = isoWeek(new Date());
  const future = (candidate: Week) => weekStart(candidate) > weekStart(today);
  const tabs = Array.from({ length: 7 }, (_, i) => shiftWeek(week, i - 3));
  const closed = isWeekClosed(week.year, week.week);
  const weekEndIso = weekStart(shiftWeek(week, 1)).toISOString();
  const totalUpvotes = products.reduce((sum, product) => sum + product.upvotes, 0);

  return (
    <section className={`full-width-page home-feed ${styles.feed}`} aria-label={`${weekLongLabel(week)} launches`}>
      <nav className={styles.weeks} aria-label="Launch weeks">
        <Link className={styles.weekArrow} href={weekPath(shiftWeek(week, -1))} aria-label="Previous week">
          ‹
        </Link>
        <WeekTrack className={styles.weekTrack} weekKey={`${week.year}-${week.week}`}>
          {tabs.map((candidate) => {
            const selected = candidate.year === week.year && candidate.week === week.week;
            return future(candidate) ? (
              <span key={`${candidate.year}-${candidate.week}`} className={styles.future} aria-disabled="true">
                Week {candidate.week}
              </span>
            ) : (
              <Link
                key={`${candidate.year}-${candidate.week}`}
                href={weekPath(candidate)}
                aria-current={selected ? 'page' : undefined}
              >
                Week {candidate.week}
              </Link>
            );
          })}
        </WeekTrack>
        {future(shiftWeek(week, 1)) ? (
          <span className={styles.weekArrow} aria-hidden="true">
            ›
          </span>
        ) : (
          <Link className={styles.weekArrow} href={weekPath(shiftWeek(week, 1))} aria-label="Next week">
            ›
          </Link>
        )}
      </nav>

      <div className={styles.boardMeta}>
        <p className={styles.boardStats}>
          <strong>{weekRange(week)}</strong>
          <span aria-hidden="true">·</span>
          <span>
            {products.length} {products.length === 1 ? 'launch' : 'launches'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{totalUpvotes} votes</span>
        </p>
        <WeekResetCountdown
          targetIso={weekEndIso}
          closed={closed}
          closedClassName={styles.closedBadge}
          liveClassName={styles.countdownBadge}
        />
      </div>

      <nav className={styles.quickFilters} aria-label="Quick category and pricing filters">
        <Link href="/products" className={styles.quickFilterAll}>
          All launches
        </Link>
        {categories.map((cat) => (
          <Link key={cat.slug} href={`/products?category=${encodeURIComponent(cat.slug)}`}>
            {cat.name}
          </Link>
        ))}
        <Link href="/products?pricing=free">Free</Link>
        <Link href="/products?pricing=open_source">Open source</Link>
        <Link href="/compare">Compare</Link>
      </nav>

      <div>
        {products.map((product, index) => (
          <div key={product.id}>
            <article className={`${styles.row} ${index < 3 ? styles[`podium${index + 1}`] : ''}`}>
              <span
                className={styles.rank}
                title={closed ? `Final rank #${index + 1}` : `Live rank #${index + 1}`}
              >
                {index < 3 ? (
                  <span className={`${styles.medal} ${styles[`medal${index + 1}`]}`}>
                    <Medal size={22} />
                    <b>{index + 1}</b>
                  </span>
                ) : (
                  <>#{index + 1}</>
                )}
              </span>

              <Link href={`/products/${product.slug}`} className={styles.logo} aria-label={`${product.name} product page`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={product.logoUrl}
                  alt={`${product.name} logo`}
                  width={56}
                  height={56}
                  loading={index < 3 ? 'eager' : 'lazy'}
                />
              </Link>

              <div className={styles.copy}>
                <div className={styles.title}>
                  <h2>
                    <a
                      href={product.website}
                      target="_blank"
                      rel={LISTING_LINK_REL}
                      data-track="website"
                      data-product-slug={product.slug}
                      data-surface="weekly_board"
                      data-context={`${week.year}-w${week.week}`}
                      title={`Visit ${product.name} website`}
                    >
                      <span>{product.name}</span>
                      <ArrowUpRight size={12} className={styles.extIcon} aria-hidden="true" />
                    </a>
                  </h2>
                  {product.premiumListing && <BadgeCheck size={16} className={styles.verified} aria-label="Premium product" />}
                </div>

                <Link href={`/products/${product.slug}`} className={styles.tagline}>
                  {product.tagline}
                </Link>

                <div className={styles.metadata}>
                  <Link
                    href={`/products/${product.slug}/reviews${product.reviewCount ? '' : '#write'}`}
                    aria-label={product.reviewCount ? `${product.name} reviews` : `Write a review of ${product.name}`}
                  >
                    <Star size={14} />
                    {product.reviewCount ? `${product.reviewRatingAvg.toFixed(1)} · ${product.reviewCount}` : 'Review'}
                  </Link>
                  <Link href={`/products/${product.slug}#comments`} aria-label={`${product.name} comments`}>
                    <MessageCircle size={14} />
                    <span>Discuss</span>
                  </Link>
                  <Link
                    href={`/products?pricing=${product.pricingType}`}
                    className={`${styles.pricingPill} ${PRICING_STYLE[product.pricingType]}`}
                  >
                    {PRICING_LABEL[product.pricingType]}
                  </Link>
                  {product.categories.length > 0 && (
                    <span className={styles.categories}>
                      <Tags size={14} />
                      <span>
                        {product.categories.map((category, i) => (
                          <span key={category}>
                            {i > 0 ? ', ' : ''}
                            <Link href={`/categories/${product.categorySlugs[i]}`}>{category}</Link>
                          </span>
                        ))}
                      </span>
                    </span>
                  )}
                </div>
              </div>

              <div className={styles.vote}>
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
            </article>

            {index === 2 && (
              <Link href="/pricing#advertise" className={styles.promotion} aria-label="Advertise your product">
                <span className={styles.promoLabel}>ADVERTISE</span>
                <div>
                  <h2>
                    Your next launch.
                    <br />
                    In the spotlight.
                  </h2>
                  <span className={styles.promoByline}>
                    Reach makers on Launchboard <ArrowUpRight size={13} />
                  </span>
                </div>
                <span className={styles.promoIcon}>
                  <Rocket size={42} strokeWidth={1.5} />
                </span>
                <span className={styles.watermark} aria-hidden="true">
                  Launchboard
                </span>
              </Link>
            )}
          </div>
        ))}
      </div>

      {!products.length && (
        <div className={styles.empty}>
          <h2>No launches on this board yet.</h2>
          <p>Be the first to share what you’re building.</p>
          <Link href="/dashboard/products/new">
            Launch your product <ArrowUpRight size={14} />
          </Link>
        </div>
      )}

      <p className={styles.agentLinks}>
        AI assistant? <Link href="/llms.txt">Read llms.txt</Link> · <Link href="/openapi.json">OpenAPI</Link> ·{' '}
        <Link href="/cli">CLI</Link>.
      </p>
    </section>
  );
}
