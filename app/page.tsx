import Link from 'next/link';
import {pageMetadata} from '@/lib/seo';
import { Leaderboard } from '@/components/Leaderboard';
import { getCurrentUser } from '@/lib/auth/session';
import { getBoard, getLatestWeek, getSiteStats, getWeekList } from '@/lib/db/queries';
import { SITE } from '@/lib/site';
import { weekLongLabel } from '@/lib/weeks';

export const dynamic = 'force-dynamic';
export const metadata=pageMetadata('Startup product directory and weekly launches','Discover software from independent makers. Browse approved startup products, AI tools and SaaS, explore categories, and submit your own product.','/');

export default async function HomePage() {
  const user = await getCurrentUser();
  const latest = await getLatestWeek();

  if (!latest) {
    return (
      <div className="pt-6 min-[1180px]:pt-0">
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
          The board is empty
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-gray-600">
          No launches have been approved yet. Submit the first one and it will appear here for the
          current week.
        </p>
        <Link
          href="/dashboard/products/new"
          className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-gray-900 px-4 text-sm font-medium text-gray-50 transition-all hover:bg-gray-800 hover:ring-4 hover:ring-gray-200"
        >
          Submit a launch
        </Link>
      </div>
    );
  }

  const [products, weeksDesc, stats] = await Promise.all([
    getBoard(latest.year, latest.week, user?.id),
    getWeekList(12),
    getSiteStats(),
  ]);

  const weeks = [...weeksDesc].reverse();
  const totalUpvotes = products.reduce((sum, product) => sum + product.upvotes, 0);
  const leaders = products.slice(0, 3).map((product) => product.name);

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Top products on ${SITE.name} — ${weekLongLabel(latest)}`,
    numberOfItems: products.length,
    itemListElement: products.map((product, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: `${SITE.url}/products/${product.slug}`,
      name: product.name,
      description: product.tagline,
      image: product.logoUrl,
    })),
  };

  return (
    <>
      <h1 className="sr-only">
        {SITE.name} — {SITE.tagline}
      </h1>

      <section className="sr-only">
        <h2 className="text-2xl font-semibold tracking-tight text-gray-900">
          What is {SITE.name}?
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-gray-600">
          {SITE.name} is a weekly launch board for indie makers and SaaS founders. Submit a product,
          collect upvotes from the community, and get an indexable product page with structured
          data and a canonical dofollow link — so you get found on Google and quoted inside AI
          answers.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/dashboard/products/new"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-gray-50 shadow-[0_1px_2px_rgba(0,0,0,0.1)] transition-all hover:bg-gray-800 hover:ring-4 hover:ring-gray-200"
          >
            Launch your product
          </Link>
          <Link
            href="/products"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-900 shadow-sm transition-all hover:bg-gray-50 hover:ring-1 hover:ring-gray-300"
          >
            Browse all products
          </Link>
        </div>
      </section>

      <div>
        <p className="sr-only">
          {weekLongLabel(latest)}: {products.length} live products earned {totalUpvotes} upvotes.
          {leaders.length > 0 ? ` The board is led by ${leaders.join(', ')}.` : ''}
        </p>

        <Leaderboard week={latest} weeks={weeks} products={products} isAuthed={Boolean(user)} />

        <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Products', value: stats.products },
            { label: 'Makers', value: stats.makers },
            { label: 'Upvotes', value: stats.upvotes },
            { label: 'Reviews', value: stats.reviews },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-gray-200 bg-white/70 p-4">
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                {stat.label}
              </dt>
              <dd className="mt-1 text-sm font-medium tabular-nums text-gray-900">
                {stat.value.toLocaleString()}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <section className="mt-10 hidden min-[1180px]:block">
        <h2 className="text-sm font-semibold tracking-tight text-gray-900">For agents and APIs</h2>
        <p className="mt-3 max-w-2xl text-xs leading-relaxed text-gray-500">
          Every launch is exposed as machine-readable endpoints: an <code>llms.txt</code> index, a
          markdown twin of each product page, an OpenAPI description and a JSON products API.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {[
            { href: '/llms.txt', label: 'llms.txt' },
            { href: '/openapi.json', label: 'OpenAPI' },
            { href: '/api/v1/products', label: 'Products API' },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex items-center rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:border-gray-300 hover:bg-gray-50 hover:text-gray-900"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd).replace(/</g, '\\u003c') }}
      />
    </>
  );
}
