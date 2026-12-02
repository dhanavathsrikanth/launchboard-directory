'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { sql } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { deleteReview, upsertReview } from '@/lib/db/writes';
import { productLaunchIsOpen } from '@/lib/db/launch-capacity';
import { SITE } from '@/lib/site';
import { enqueueMakerEmail, enqueueMakerEvent, scheduleWebhookDispatch } from '@/lib/webhook-outbox';

export type ReviewState = { error: string } | { ok: true } | null;

const reviewInput = z.object({
  productId: z.string().uuid(),
  slug: z.string().min(1),
  rating: z.coerce.number().int().min(1, 'Pick a rating from 1 to 5.').max(5),
  body: z.string().trim().min(10, 'Write at least 10 characters.').max(2000),
});

export async function submitReview(
  _prev: ReviewState,
  formData: FormData,
): Promise<ReviewState> {
  const user = await getCurrentUser();
  const slug = String(formData.get('slug') ?? '');
  if (!user) redirect(`/auth/sign-in?next=/products/${slug}/reviews`);

  const parsed = reviewInput.safeParse({
    productId: formData.get('productId'),
    slug,
    rating: formData.get('rating'),
    body: formData.get('body'),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check your review and try again.' };
  }

  if(!await productLaunchIsOpen(parsed.data.productId))return {error:'Reviews open when the product’s launch week starts, Monday at 00:00 UTC.'};
  await upsertReview({
    productId: parsed.data.productId,
    userId: user.id,
    authorName: user.name,
    rating: parsed.data.rating,
    body: parsed.data.body,
  });

  const productRows = await sql`
    select name, slug, maker_id::text as maker_id
    from products
    where id = ${parsed.data.productId}::uuid
    limit 1
  `;
  const product = productRows[0];
  if (product?.maker_id && String(product.maker_id) !== user.id) {
    const makerId = String(product.maker_id);
    const productName = String(product.name);
    const reviewPath = `/products/${parsed.data.slug}/reviews`;
    const excerpt = parsed.data.body.slice(0, 180);
    await Promise.all([
      sql`
        insert into notifications (user_id, message, href)
        values (
          ${makerId}::uuid,
          ${`${user.name} left a ${parsed.data.rating}★ review on ${productName}.`},
          ${reviewPath}
        )
      `,
      enqueueMakerEmail({
        userId: makerId,
        prefKey: 'updates',
        subject: `New ${parsed.data.rating}★ review on ${productName}`,
        body: `${user.name} rated ${productName} ${parsed.data.rating}/5:\n\n"${excerpt}"\n\nRead & reply: ${SITE.url}${reviewPath}`,
      }),
      enqueueMakerEvent({
        userId: makerId,
        event: 'review.created',
        payload: {
          productId: parsed.data.productId,
          productName,
          authorName: user.name,
          rating: parsed.data.rating,
          excerpt,
          url: reviewPath,
        },
      }),
    ]);
    scheduleWebhookDispatch();
  }

  revalidatePath(`/products/${parsed.data.slug}`);
  revalidatePath(`/products/${parsed.data.slug}/reviews`);
  redirect(`/products/${parsed.data.slug}/reviews?posted=1`);
}

export async function removeReview(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/sign-in');

  const reviewId = String(formData.get('reviewId') ?? '');
  const slug = String(formData.get('slug') ?? '');

  if (reviewId) await deleteReview(reviewId, user.id);

  revalidatePath(`/products/${slug}`);
  revalidatePath(`/products/${slug}/reviews`);
  redirect(`/products/${slug}/reviews`);
}
