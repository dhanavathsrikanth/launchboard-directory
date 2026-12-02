'use client';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

import { useActionState, useState } from 'react';
import { Icon } from './Icons';
import { submitReview, type ReviewState } from '@/lib/actions/reviews';

const initial: ReviewState = null;

export function ReviewForm({
  productId,
  slug,
  productName,
  existing,
}: {
  productId: string;
  slug: string;
  productName: string;
  existing?: { rating: number; body: string };
}) {
  const [state, formAction, pending] = useActionState(submitReview, initial);
  const [rating, setRating] = useState(existing?.rating ?? 0);

  return (
    <form action={formAction} className="mt-4 space-y-4">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="rating" value={rating} />

      <div>
        <span className="mb-1.5 block text-xs font-medium text-gray-600">Rating</span>
        <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating out of 5">
          {[1, 2, 3, 4, 5].map((n) => (
            <Button variant="ghost"
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} star${n === 1 ? '' : 's'}`}
              onClick={() => setRating(n)}
              className="rounded-md p-1 transition-colors hover:bg-amber-50"
            >
              <Icon
                name="star"
                className={`h-6 w-6 ${n <= rating ? 'text-amber-500' : 'text-gray-300'}`}
              />
            </Button>
          ))}
          <span className="ml-2 text-xs text-gray-500">
            {rating > 0 ? `${rating} / 5` : 'Pick a rating'}
          </span>
        </div>
      </div>

      <div>
        <label htmlFor="body" className="mb-1.5 block text-xs font-medium text-gray-600">
          Your review
        </label>
        <Textarea
          id="body"
          name="body"
          rows={4}
          required
          minLength={10}
          maxLength={2000}
          defaultValue={existing?.body ?? ''}
          placeholder={`What did you think of ${productName}?`}
          className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-gray-400 focus:ring-2 focus:ring-gray-200"
        />
      </div>

      {state && 'error' in state ? (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      ) : null}

      <Button
        type="submit"
        disabled={pending}
        className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 text-sm font-medium text-gray-50 shadow-[0_1px_2px_rgba(0,0,0,0.1)] transition-all hover:bg-gray-800 hover:ring-4 hover:ring-gray-200 disabled:opacity-60"
      >
        {pending ? 'Saving…' : existing ? 'Update review' : 'Publish review'}
      </Button>
      <p className="text-xs text-gray-400">
        One review per product; publishing again replaces your previous review.
      </p>
    </form>
  );
}
