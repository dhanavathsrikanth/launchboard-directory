import { PageHeading } from '@/components/DirectoryUI';
import { Card } from '@/components/ui/card';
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
import { hasLaunchStarted } from '@/lib/launch-policy';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,searchParams,
}: {
  searchParams:Promise<{page?:string}>;
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page=Math.max(1,Math.min(10000,parseInt((await searchParams).page??'1')||1));
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  const metadata=pageMetadata(`Reviews for ${product.name}`,`Read and write reviews for ${product.name} on ${SITE.name}.`,`/products/${product.slug}/reviews${page>1?'?page='+page:''}`);
  return product.reviewCount?metadata:{...metadata,robots:{index:false,follow:true},alternates:{canonical:`/products/${product.slug}`}};
}

export default async function ReviewsPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ posted?: string;page?:string }>;
}) {
  const { slug } = await params;
  const { posted,page:pageValue } = await searchParams;
  const page=Math.max(1,Math.min(10000,parseInt(pageValue??'1')||1));

  const user = await getCurrentUser();
  const product = await getProductBySlug(slug, user?.id);
  if (!product) notFound();

  const reviews = await getReviews(product.id, user?.id,(page-1)*20,21);
  const hasMore=reviews.length>20;reviews.splice(20);
  const mine = reviews.find((review) => review.isMine);

  return (
    <div className="full-width-page">
      <PageHeading title={`Reviews for ${product.name}`} description={product.reviewCount > 0 ? `${product.reviewCount} ${product.reviewCount === 1 ? 'review' : 'reviews'} · ${product.reviewRatingAvg.toFixed(1)} average rating` : 'No reviews yet. Share your experience to help other makers.'}/>

      {posted ? (
        <p
          role="status"
          className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          Thanks — your review is live.
        </p>
      ) : null}

      <Card id="write" className="mx-5 mb-6 gap-0 rounded-xl border-slate-200 bg-white p-5 shadow-none sm:mx-7 sm:p-7">
        <h2 className="text-lg font-semibold tracking-tight text-gray-900">
          {mine ? 'Your review' : 'Write a review'}
        </h2>

        {!hasLaunchStarted(product.launchWeek)?<p className="mt-4 text-sm text-gray-600">Reviews open when this product’s launch week starts, Monday at 00:00 UTC.</p>:user ? (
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
      </Card>

      <section className="mt-6 px-5 sm:px-7">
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
        <nav aria-label="Review pages" className="my-6 flex justify-between text-sm">{page>1?<Link href={`?page=${page-1}`}>← Previous reviews</Link>:<span/>}{hasMore&&<Link href={`?page=${page+1}`}>More reviews →</Link>}</nav>
      </section>
    </div>
  );
}
