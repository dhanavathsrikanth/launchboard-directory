import { FEATURED_BADGES } from '@/lib/site';

/**
 * "Featured on" strip. Renders nothing until badges are configured in
 * `lib/site.ts` — no point advertising empty space.
 */
export function BadgeMarquee() {
  if (FEATURED_BADGES.length === 0) return null;

  const badges = [...FEATURED_BADGES, ...FEATURED_BADGES];

  return (
    <section
      aria-label="Featured on"
      className="relative -mb-4 w-full overflow-hidden border-y border-dashed border-gray-300 bg-gray-50 py-5"
    >
      <div
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-gray-50 to-transparent sm:w-20"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-gray-50 to-transparent sm:w-20"
        aria-hidden="true"
      />
      <div className="badge-marquee-track flex w-max items-center" style={{ animationDuration: '72s' }}>
        {badges.map((badge, i) => (
          <a
            key={`${badge.href}-${i}`}
            href={badge.href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            aria-label={`Featured on ${badge.label}`}
            aria-hidden={i >= FEATURED_BADGES.length}
            tabIndex={i >= FEATURED_BADGES.length ? -1 : undefined}
            className="mr-10 flex shrink-0 items-center transition-opacity hover:opacity-80 sm:mr-14"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={badge.image}
              alt={`Featured on ${badge.label}`}
              width={badge.width}
              height={badge.height}
              loading="lazy"
              draggable={false}
              className="block h-10 w-auto select-none sm:h-12"
            />
          </a>
        ))}
      </div>
    </section>
  );
}
