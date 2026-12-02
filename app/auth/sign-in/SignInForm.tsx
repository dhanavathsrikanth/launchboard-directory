'use client';
import { Button } from '@/components/ui/button';

import { useActionState } from 'react';
import Link from 'next/link';
import { signInWithEmail, type AuthState } from '@/lib/actions/auth';
import { ArrowRightIcon, LockIcon, MailIcon } from '@/components/auth/icons';
import { AuthField } from '@/components/auth/fields';

const initial: AuthState = null;

export function SignInForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(signInWithEmail, initial);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />

      <AuthField
        id="email"
        name="email"
        type="email"
        label="Email address"
        placeholder="you@example.com"
        autoComplete="email"
        icon={<MailIcon />}
      />

      <AuthField
        id="password"
        name="password"
        type="password"
        label="Password"
        placeholder="Your password"
        autoComplete="current-password"
        icon={<LockIcon />}
      />

      {state && 'error' in state ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}

      <Button
        type="submit"
        disabled={pending}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 text-sm font-medium text-gray-50 shadow-[0_1px_2px_rgba(0,0,0,0.1)] transition-colors hover:bg-gray-800 hover:ring-4 hover:ring-gray-200 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? 'Signing in…' : 'Sign in'}
        {pending ? null : <ArrowRightIcon />}
      </Button>

      <p className="text-center text-sm text-gray-500">
        New here?{' '}
        <Link
          href={`/auth/sign-up?next=${encodeURIComponent(next)}`}
          className="font-medium text-gray-900 underline underline-offset-2"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}
