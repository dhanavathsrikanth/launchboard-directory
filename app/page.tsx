import { pageMetadata } from '@/lib/seo';
import { HeroBanner } from '@/components/HeroBanner';
import { HomeLeaderboard } from '@/components/HomeLeaderboard';
import { WhyLaunchboard } from '@/components/WhyLaunchboard';
import { getCurrentUser } from '@/lib/auth/session';
import { getBoard, getCategories, getLatestWeek } from '@/lib/db/queries';
import { SITE } from '@/lib/site';
import { isoWeek, weekLongLabel } from '@/lib/weeks';

export const dynamic = 'force-dynamic';
export const metadata = pageMetadata(
  'Startup product directory and weekly launches',
  'Discover software from independent makers. Browse approved startup products, AI tools and SaaS, explore categories, and submit your own product.',
  '/'
);

export default async function HomePage() {
  const [user, latest, rawCategories] = await Promise.all([
    getCurrentUser(),
    getLatestWeek(),
    getCategories().catch(() => []),
  ]);
  const week = latest ?? isoWeek(new Date());
  const products = latest ? await getBoard(week.year, week.week, user?.id) : [];
  const totalUpvotes = products.reduce((sum, product) => sum + product.upvotes, 0);
  const quickCategories = [...rawCategories]
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
    .map((c) => ({ name: c.name, slug: c.slug }));

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Top products on ${SITE.name} — ${weekLongLabel(week)}`,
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
      <div className="sr-only">
        <h1>{SITE.name} — {SITE.tagline}</h1>
        <h2>What is {SITE.name}?</h2>
        <p>
          {SITE.name} is a weekly launch board for indie makers and SaaS founders. Discover products,
          collect community upvotes, and launch with a permanent product page.
        </p>
        <h2>{weekLongLabel(week)} product launches</h2>
        <p>
          {products.length} live products earned {totalUpvotes} upvotes.
          {products.length ? ` The board is led by ${products.slice(0, 3).map(p => p.name).join(', ')}.` : ''}
        </p>
      </div>

      <HeroBanner />
      <HomeLeaderboard week={week} products={products} isAuthed={Boolean(user)} categories={quickCategories} />
      <WhyLaunchboard />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd).replace(/</g, '\\u003c') }}
      />
    </>
  );
}
