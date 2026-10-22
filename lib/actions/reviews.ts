'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth/session';
import { deleteReview, upsertReview } from '@/lib/db/writes';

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

  await upsertReview({
    productId: parsed.data.productId,
    userId: user.id,
    authorName: user.name,
    rating: parsed.data.rating,
    body: parsed.data.body,
  });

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
