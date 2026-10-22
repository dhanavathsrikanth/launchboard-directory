import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { SITE } from '@/lib/site';
import { AuthPanel } from '@/components/auth/AuthPanel';
import { AuthDivider } from '@/components/auth/fields';
import { GoogleButton } from '@/components/auth/GoogleButton';
import { SignInForm } from './SignInForm';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Sign in',
  description: `Sign in to ${SITE.name}.`,
};

/** Messages Better Auth may hand back on the error callback. */
const OAUTH_ERRORS: Record<string, string> = {
  access_denied: 'Google sign-in was cancelled.',
  OAuthAccountNotLinked: 'That email already has a password account. Sign in with your password.',
  account_not_linked:
    'That email already has a password account. Sign in with your password to link Google.',
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const target = next?.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';

  const user = await getCurrentUser();
  if (user) redirect(target);

  const oauthError = error
    ? (OAUTH_ERRORS[error] ?? 'Sign-in with Google did not complete. Please try again.')
    : null;

  return (
    <AuthPanel
      title={`Welcome to ${SITE.name}`}
      subtitle="Sign in or create your account to get started"
    >
      {oauthError ? (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {oauthError}
        </p>
      ) : null}

      <GoogleButton next={target} />
      <AuthDivider label="or continue with email" />
      <SignInForm next={target} />
    </AuthPanel>
  );
}
