'use client';
import { Button } from '@/components/ui/button';

import { useActionState } from 'react';
import Link from 'next/link';
import { signUpWithEmail, type AuthState } from '@/lib/actions/auth';
import { ArrowRightIcon, LockIcon, MailIcon, UserIcon } from '@/components/auth/icons';
import { AuthField } from '@/components/auth/fields';

const initial: AuthState = null;

export function SignUpForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(signUpWithEmail, initial);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />

      <AuthField
        id="name"
        name="name"
        type="text"
        label="Your name"
        placeholder="Ada Lovelace"
        autoComplete="name"
        icon={<UserIcon />}
      />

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
        placeholder="At least 8 characters"
        autoComplete="new-password"
        minLength={8}
        icon={<LockIcon />}
        hint="Use at least 8 characters."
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
        {pending ? 'Creating account…' : 'Create account'}
        {pending ? null : <ArrowRightIcon />}
      </Button>

      <p className="text-center text-sm text-gray-500">
        Already have an account?{' '}
        <Link
          href={`/auth/sign-in?next=${encodeURIComponent(next)}`}
          className="font-medium text-gray-900 underline underline-offset-2"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
