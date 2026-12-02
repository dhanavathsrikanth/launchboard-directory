'use client';
import { Button } from '@/components/ui/button';

import { useState } from 'react';
import { GoogleIcon } from './icons';
import { authClient } from '@/lib/auth/client';

/**
 * Starts Google's sign-in through the Neon SDK, including its OAuth handling.
 */
export function GoogleButton({ next }: { next: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setPending(true);
    setError(null);
    try {
      const { error } = await authClient.signIn.social({
        provider: 'google',
        callbackURL: new URL(next, window.location.origin).href,
        errorCallbackURL: new URL('/auth/sign-in', window.location.origin).href,
      });
      if (error) {
        throw new Error(error.message ?? 'Google sign-in is unavailable right now.');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not reach the auth server.');
      setPending(false);
    }
  }

  return (
    <div>
      <Button
        type="button"
        onClick={start}
        disabled={pending}
        className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-gray-200 bg-white px-4 text-sm font-medium text-gray-900 shadow-[inset_0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-gray-900" />
        ) : (
          <GoogleIcon />
        )}
        {pending ? 'Connecting to Google…' : 'Continue with Google'}
      </Button>
      {error ? (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
