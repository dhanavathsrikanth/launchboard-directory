'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Icon } from './Icons';
import { toggleVote } from '@/lib/actions/vote';
import { hasLaunchStarted } from '@/lib/launch-policy';

export function VoteButton({
  launchId,
  initial,
  hasVoted,
  isAuthed,
  slug,
  label,
  launchWeek='',
}: {
  launchId: string | null;
  initial: number;
  hasVoted: boolean;
  isAuthed: boolean;
  slug: string;
  label: string;
  launchWeek?:string;
}) {
  const router = useRouter();
  const [votes, setVotes] = useState(initial);
  const [voted, setVoted] = useState(hasVoted);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const disabled = !launchId || pending || !hasLaunchStarted(launchWeek);

  function onClick() {
    setError(null);

    if (!isAuthed) {
      router.push(`/auth/sign-in?next=/products/${slug}`);
      return;
    }

    if (!launchId) {
      setError('This product is not on a board yet.');
      return;
    }

    // Optimistic flip, reconciled with the server's authoritative count.
    const optimisticVoted = !voted;
    const optimisticVotes = votes + (optimisticVoted ? 1 : -1);
    setVoted(optimisticVoted);
    setVotes(Math.max(0, optimisticVotes));

    startTransition(async () => {
      const result = await toggleVote(launchId, slug);
      if (result.ok) {
        setVoted(result.voted);
        setVotes(result.upvotes);
        router.refresh();
      } else {
        setVoted(!optimisticVoted);
        setVotes(votes);
        if (result.error === 'AUTH_REQUIRED') {
          router.push(`/auth/sign-in?next=/products/${slug}`);
        } else {
          setError(result.error);
        }
      }
    });
  }

  return (
    <div className="flex flex-col items-center gap-1">
      <Button
        variant="outline"
        type="button"
        aria-label={`Upvote ${label}`}
        aria-pressed={voted}
        disabled={disabled}
        onClick={onClick}
        className={`group/vote flex min-h-[48px] min-w-[48px] flex-col items-center justify-center gap-0.5 rounded-[12px] border px-3.5 py-1.5 font-semibold tabular-nums transition-all disabled:opacity-60 ${
          voted
            ? 'border-amber-300 bg-amber-50 text-amber-700 shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
            : 'border-gray-200 bg-white text-gray-900 shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:border-gray-300 hover:bg-gray-50 hover:shadow-md'
        }`}
      >
        <Icon
          name="up"
          className={`h-[18px] w-[18px] shrink-0 transition-transform group-hover/vote:-translate-y-0.5 ${
            voted ? 'text-amber-600' : 'text-gray-900'
          }`}
        />
        <span className="text-xs">{votes}</span>
      </Button>
      {error ? (
        <span role="status" className="max-w-[9rem] text-center text-[10px] leading-tight text-red-600">
          {error}
        </span>
      ) : null}
    </div>
  );
}
