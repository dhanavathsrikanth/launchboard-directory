import { PageBreadcrumbs } from '@/components/PageBreadcrumbs';
import { pageMetadata } from '@/lib/seo';
import Link from 'next/link';
import { getCuratedDigest, type CuratedDigest } from '@/lib/newsletter';
import { NewsletterSubscribeBox } from '@/components/NewsletterSubscribeBox';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata(
  'Curated Newsletter & Digests',
  'Weekly digests and daily drops of the top trending indie products, maker spotlights, and startup tools.',
  '/newsletter'
);

export default async function NewsletterPage() {
  const weeklyDigest = await getCuratedDigest('weekly');
  const dailyDigest = await getCuratedDigest('daily');

  return (
    <div className="pt-6 min-[1180px]:pt-0 max-w-4xl pb-16">
      <PageBreadcrumbs title="Newsletter"/>
      
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-gray-200 pb-6">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md">
            Launchboard Digest
          </span>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-gray-900">
            Curated Indie Launches & Digests
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-gray-600 max-w-2xl">
            Get the best new software, developer tools, and bootstrapped startups delivered directly to your inbox.
            Join thousands of founders, engineers, and product enthusiasts.
          </p>
        </div>
      </div>

      {/* Subscription Box */}
      <div className="mt-8">
        <NewsletterSubscribeBox />
      </div>

      {/* Current Weekly Edition Spotlight */}
      <section className="mt-12">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Latest Weekly Edition</h2>
          <span className="text-xs text-gray-500 font-mono">{weeklyDigest.periodLabel}</span>
        </div>

        {weeklyDigest.spotlight && (
          <div className="rounded-xl border border-blue-100 bg-gradient-to-br from-blue-50/50 to-white p-6 shadow-xs">
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
              ★ Product of the Week
            </span>
            <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-xl font-bold text-gray-900">
                  <Link href={`/products/${weeklyDigest.spotlight.slug}`} className="hover:text-blue-600 transition-colors">
                    {weeklyDigest.spotlight.name}
                  </Link>
                </h3>
                <p className="mt-1 text-sm text-gray-600">{weeklyDigest.spotlight.tagline}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 shadow-2xs">
                  ▲ {weeklyDigest.spotlight.upvotes} upvotes
                </span>
                <Link
                  href={`/products/${weeklyDigest.spotlight.slug}`}
                  className="button-primary text-xs no-underline! text-white! py-1.5 px-3 rounded-lg"
                >
                  View Launch →
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Top Launches Table / Grid */}
        <div className="mt-6 divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white shadow-2xs overflow-hidden">
          {weeklyDigest.products.map((p, idx) => (
            <div key={p.id} className="p-4 sm:p-5 flex items-start sm:items-center justify-between gap-4 hover:bg-gray-50/60 transition-colors">
              <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                <span className="flex-none w-6 text-sm font-bold text-gray-400 text-center">
                  #{idx + 2}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link href={`/products/${p.slug}`} className="text-sm font-semibold text-gray-900 hover:text-blue-600 truncate">
                      {p.name}
                    </Link>
                    <span className="text-[11px] text-gray-400 font-mono">·</span>
                    <span className="text-[11px] text-gray-500 capitalize">{p.pricingType}</span>
                    {p.categories.length > 0 && (
                      <span className="text-[11px] text-gray-400">({p.categories[0]})</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 truncate max-w-md sm:max-w-xl mt-0.5">
                    {p.tagline}
                  </p>
                </div>
              </div>

              <div className="flex-none flex items-center gap-3">
                <span className="text-xs font-medium text-gray-600 bg-gray-50 border border-gray-200 rounded px-2 py-0.5">
                  ▲ {p.upvotes}
                </span>
                <Link
                  href={`/products/${p.slug}`}
                  className="hidden sm:inline-block text-xs font-semibold text-blue-600 hover:text-blue-800"
                >
                  Explore →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Daily Drop Preview */}
      <section className="mt-14">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Daily Drops Edition</h2>
            <p className="text-xs text-gray-500 mt-0.5">Rapid daily pulses for founders keeping up with every new launch.</p>
          </div>
          <span className="text-xs text-gray-500 font-mono">{dailyDigest.periodLabel}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {dailyDigest.products.slice(0, 4).map((item) => (
            <div key={item.id} className="rounded-xl border border-gray-200 bg-white p-4 hover:border-gray-300 transition-colors">
              <div className="flex items-center justify-between gap-2">
                <Link href={`/products/${item.slug}`} className="text-sm font-semibold text-gray-900 hover:text-blue-600">
                  {item.name}
                </Link>
                <span className="text-[11px] font-mono text-gray-500 bg-gray-50 px-1.5 py-0.5 rounded border border-gray-100">
                  ▲ {item.upvotes}
                </span>
              </div>
              <p className="mt-1 text-xs text-gray-500 line-clamp-2">{item.tagline}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
