import type { Metadata } from 'next';
import {pageMetadata,absoluteUrl,breadcrumbs,faqSchema} from '@/lib/seo';
import {StructuredData} from '@/components/StructuredData';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/Icons';
import { ProductRow } from '@/components/ProductRow';
import { VoteButton } from '@/components/VoteButton';
import { getCurrentUser } from '@/lib/auth/session';
import { getProductBySlug, getRelatedProducts, getReviews } from '@/lib/db/queries';
import { PRICING_LABEL, PRICING_STYLE, SITE } from '@/lib/site';
import { ProductExtras } from '@/components/ProductExtras';
import {ListingBadge} from '@/components/ListingBadge';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: 'Product not found' };

  return {...pageMetadata(`${product.name}: ${product.tagline}`,`${product.tagline} Explore ${product.name}'s description, pricing model, categories and official website.`,`/products/${product.slug}`,{image:product.logoUrl}),alternates:{canonical:absoluteUrl(`/products/${product.slug}`),types:{'text/markdown':absoluteUrl(`/api/md/${product.slug}`)}}};
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  const product = await getProductBySlug(slug, user?.id);
  if (!product) notFound();

  const [related, reviews] = await Promise.all([
    getRelatedProducts(product.id, 4),
    getReviews(product.id, user?.id),
  ]);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    '@id': absoluteUrl('/products/'+product.slug)+'#software',
    mainEntityOfPage: absoluteUrl('/products/'+product.slug),
    sameAs: product.website,
    name: product.name,
    description: product.description ?? product.tagline,
    image: product.logoUrl,
    url: `${SITE.url}/products/${product.slug}`,
    applicationCategory: product.categories.join(', ') || 'SoftwareApplication',
    offers: product.pricingType==='free' ? {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
      description: PRICING_LABEL[product.pricingType],
    } : undefined,
    aggregateRating:
      product.reviewCount > 0
        ? {
            '@type': 'AggregateRating',
            ratingValue: Number(product.reviewRatingAvg.toFixed(1)),
            reviewCount: product.reviewCount,
          }
        : undefined,
  };

  const questions:[string,string][]=[
    [`What is ${product.name}?`,product.tagline],
    [`What is the pricing model for ${product.name}?`,`${product.name} is listed as ${PRICING_LABEL[product.pricingType]}. Confirm the current plans, limits and prices on the official website.`],
    [`Where can I find the official ${product.name} website?`, `The official website provided with this approved listing is ${product.website}. Use the Visit website link on this page to review current product details.`],
  ];
  return (
    <div className="pt-6 min-[1180px]:pt-0"><StructuredData data={breadcrumbs([{name:"Home",path:"/"},{name:"Products",path:"/products"},{name:product.name,path:"/products/"+product.slug}])}/><StructuredData data={faqSchema(questions)}/>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-xs text-gray-400">
        <Link href="/" className="transition-colors hover:text-gray-700">
          Home
        </Link>
        <span>/</span>
        <Link href="/products" className="transition-colors hover:text-gray-700">
          Products
        </Link>
        <span>/</span>
        <span className="truncate text-gray-600">{product.name}</span>
      </nav>

      <div className="flex flex-col gap-6 rounded-2xl border border-gray-200 bg-white/70 p-5 sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white ring-1 ring-black/5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.logoUrl}
              alt={`${product.name} logo`}
              width={80}
              height={80}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl">
                {product.name}
              </h1>
              {product.premiumListing ? (
                <Icon name="verified" className="h-5 w-5 shrink-0 text-yellow-500" />
              ) : null}
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                  PRICING_STYLE[product.pricingType]
                }`}
              >
                {PRICING_LABEL[product.pricingType]}
              </span>
            </div>

            <p className="mt-2 max-w-xl text-sm leading-relaxed text-gray-600">{product.tagline}</p>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <a
                href={product.website}
                data-product-slug={product.slug}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 text-sm font-medium text-gray-50 shadow-[0_1px_2px_rgba(0,0,0,0.1)] transition-all hover:bg-gray-800 hover:ring-4 hover:ring-gray-200"
              >
                Visit website
                <Icon name="external" className="h-4 w-4" />
              </a>
              <Link
                href={`/products/${product.slug}/reviews`}
                className="inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 text-sm font-medium text-gray-900 shadow-sm transition-all hover:bg-gray-50 hover:ring-1 hover:ring-gray-300"
              >
                <Icon name="starOutline" className="h-4 w-4 text-amber-500" />
                {product.reviewCount > 0 ? 'Read reviews' : 'Write a review'}
              </Link>
            </div>
          </div>

          <div className="flex shrink-0 flex-row items-center gap-4 sm:flex-col sm:items-end">
            <VoteButton
              launchId={product.launchId}
              initial={product.upvotes}
              hasVoted={product.hasVoted}
              isAuthed={Boolean(user)}
              slug={product.slug}
              label={product.name}
            />
            <p className="text-xs text-gray-400">
              Rank #{product.rank}
              {product.launchWeek ? ` · ${product.launchWeek}` : ''}
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-4 border-t border-dashed border-gray-200 pt-5 sm:grid-cols-4">
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
              Upvotes
            </dt>
            <dd className="mt-1 text-lg font-semibold tabular-nums text-gray-900">
              {product.upvotes}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
              Reviews
            </dt>
            <dd className="mt-1 text-lg font-semibold tabular-nums text-gray-900">
              {product.reviewCount}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
              Rating
            </dt>
            <dd className="mt-1 text-lg font-semibold tabular-nums text-gray-900">
              {product.reviewCount > 0 ? product.reviewRatingAvg.toFixed(1) : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
              Pricing
            </dt>
            <dd className="mt-1 text-lg font-semibold text-gray-900">
              {PRICING_LABEL[product.pricingType]}
            </dd>
          </div>
        </dl>

        {product.categories.length ? (
          <div className="border-t border-dashed border-gray-200 pt-5">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
              Categories
            </p>
            <div className="flex flex-wrap gap-2">
              {product.categories.map((category, index) => (
                <Link
                  key={category}
                  href={`/categories/${product.categorySlugs[index]}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:border-gray-300 hover:bg-gray-50 hover:text-gray-900"
                >
                  <Icon name="tag" className="h-3.5 w-3.5 text-gray-400" />
                  {category}
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <section className="mt-6 rounded-2xl border border-gray-200 bg-white/70 p-5 sm:p-7">
        <h2 className="text-lg font-semibold tracking-tight text-gray-900">About {product.name}</h2>
        <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-gray-600">
          {product.description ??
            `${product.name} is ${product.tagline.replace(/\.$/, '')}. It was launched on ${SITE.name}${
              product.launchWeek ? ` during ${product.launchWeek}` : ''
            } and currently holds ${product.upvotes} upvote${product.upvotes === 1 ? '' : 's'}.`}
        </p>
        {product.makerName ? (
          <p className="mt-3 text-sm text-gray-500">
            Submitted by <span className="font-medium text-gray-700">{product.makerName}</span>.
          </p>
        ) : null}

        {reviews.length > 0 ? (
          <div className="mt-6 border-t border-dashed border-gray-200 pt-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900">Latest reviews</h3>
              <Link
                href={`/products/${product.slug}/reviews`}
                className="text-xs font-medium text-gray-500 hover:text-gray-900 hover:underline"
              >
                All {product.reviewCount} →
              </Link>
            </div>
            <ul className="mt-3 space-y-3">
              {reviews.slice(0, 2).map((review) => (
                <li key={review.id} className="rounded-xl border border-gray-100 bg-white p-3">
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <span className="font-medium text-gray-800">{review.authorName}</span>
                    <span className="flex items-center" aria-label={`${review.rating} out of 5`}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Icon
                          key={n}
                          name="star"
                          className={`h-3 w-3 ${n <= review.rating ? 'text-amber-500' : 'text-gray-200'}`}
                        />
                      ))}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-3 text-sm text-gray-600">{review.body}</p>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="mt-5 rounded-xl border border-dashed border-gray-200 bg-gray-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Machine-readable
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Link
              href={`/api/md/${product.slug}`}
              className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:text-gray-900"
            >
              Markdown twin
            </Link>
            <Link
              href="/llms.txt"
              className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:text-gray-900"
            >
              llms.txt
            </Link>
            <Link
              href="/openapi.json"
              className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:text-gray-900"
            >
              OpenAPI
            </Link>
          </div>
        </div>
      </section>

      <section className="content-copy mt-6 rounded-2xl border border-gray-200"><h2 className="mt-0!">Questions about {product.name}</h2>{questions.map(([q,a])=><section key={q}><h3>{q}</h3><p>{a}</p></section>)}<p><Link href="/products">Compare more startup products</Link> · <Link href="/listing-policy">How listings and website links work</Link></p></section>
      <ListingBadge name={product.name} slug={product.slug} origin={SITE.url} website={product.website}/>
      <ProductExtras id={product.id} slug={product.slug}/>
      {related.length ? (
        <section className="mt-6">
          <h2 className="mb-3 text-lg font-semibold tracking-tight text-gray-900">
            Related launches
          </h2>
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white/60">
            {related.map((entry, index) => (
              <ProductRow
                key={entry.id}
                product={entry}
                rank={index + 1}
                isAuthed={Boolean(user)}
              />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
