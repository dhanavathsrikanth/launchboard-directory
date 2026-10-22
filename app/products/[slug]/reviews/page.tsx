import type { Metadata } from 'next';
import {pageMetadata} from '@/lib/seo';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/Icons';
import { ReviewForm } from '@/components/ReviewForm';
import { removeReview } from '@/lib/actions/reviews';
import { getCurrentUser } from '@/lib/auth/session';
import { getProductBySlug, getReviews } from '@/lib/db/queries';
import { SITE } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: 'Product not found' };
  return pageMetadata(`Reviews for ${product.name}`,`Read and write reviews for ${product.name} on ${SITE.name}.`,`/products/${product.slug}/reviews`);
}

export default async function ReviewsPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ posted?: string }>;
}) {
  const { slug } = await params;
  const { posted } = await searchParams;

  const user = await getCurrentUser();
  const product = await getProductBySlug(slug, user?.id);
  if (!product) notFound();

  const reviews = await getReviews(product.id, user?.id);
  const mine = reviews.find((review) => review.isMine);

  return (
    <div className="pt-6 min-[1180px]:pt-0">
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-xs text-gray-400">
        <Link href="/products" className="transition-colors hover:text-gray-700">
          Products
        </Link>
        <span>/</span>
        <Link href={`/products/${product.slug}`} className="transition-colors hover:text-gray-700">
          {product.name}
        </Link>
        <span>/</span>
        <span className="text-gray-600">Reviews</span>
      </nav>

      <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
        Reviews for {product.name}
      </h1>
      <p className="mt-2 text-sm text-gray-600">
        {product.reviewCount > 0
          ? `${product.reviewCount} review${product.reviewCount === 1 ? '' : 's'} · ${product.reviewRatingAvg.toFixed(1)} average rating`
          : 'No reviews yet — be the first to write one.'}
      </p>

      {posted ? (
        <p
          role="status"
          className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          Thanks — your review is live.
        </p>
      ) : null}

      <div id="write" className="mt-6 rounded-2xl border border-gray-200 bg-white/70 p-5 sm:p-7">
        <h2 className="text-lg font-semibold tracking-tight text-gray-900">
          {mine ? 'Your review' : 'Write a review'}
        </h2>

        {user ? (
          <ReviewForm
            productId={product.id}
            slug={product.slug}
            productName={product.name}
            existing={mine ? { rating: mine.rating, body: mine.body } : undefined}
          />
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4">
            <p className="text-sm text-gray-600">
              You need an account to review {product.name}.
            </p>
            <Link
              href={`/auth/sign-in?next=/products/${product.slug}/reviews`}
              className="mt-3 inline-flex h-9 items-center justify-center rounded-xl bg-gray-900 px-4 text-sm font-medium text-gray-50 transition-all hover:bg-gray-800"
            >
              Sign in to review
            </Link>
          </div>
        )}
      </div>

      <section className="mt-6">
        <h2 className="text-lg font-semibold tracking-tight text-gray-900">All reviews</h2>
        {reviews.length === 0 ? (
          <p className="mt-3 text-sm text-gray-500">Nothing here yet.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {reviews.map((review) => (
              <li
                key={review.id}
                className="rounded-2xl border border-gray-200 bg-white/70 p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-gray-900">{review.authorName}</span>
                  <span className="flex items-center" aria-label={`${review.rating} out of 5`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Icon
                        key={n}
                        name="star"
                        className={`h-3.5 w-3.5 ${n <= review.rating ? 'text-amber-500' : 'text-gray-200'}`}
                      />
                    ))}
                  </span>
                  <time className="text-xs text-gray-400" dateTime={review.createdAt.toISOString()}>
                    {new Intl.DateTimeFormat('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    }).format(review.createdAt)}
                  </time>
                  {review.isMine ? (
                    <form action={removeReview} className="ml-auto">
                      <input type="hidden" name="reviewId" value={review.id} />
                      <input type="hidden" name="slug" value={product.slug} />
                      <button
                        type="submit"
                        className="text-xs font-medium text-gray-400 transition-colors hover:text-red-600"
                      >
                        Delete
                      </button>
                    </form>
                  ) : null}
                </div>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-gray-600">
                  {review.body}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
