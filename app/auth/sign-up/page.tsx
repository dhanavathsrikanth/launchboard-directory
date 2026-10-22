import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { SITE } from '@/lib/site';
import { AuthPanel } from '@/components/auth/AuthPanel';
import { AuthDivider } from '@/components/auth/fields';
import { GoogleButton } from '@/components/auth/GoogleButton';
import { SignUpForm } from './SignUpForm';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Create an account',
  description: `Create an account on ${SITE.name} and launch your product.`,
};

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const target = next?.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';

  const user = await getCurrentUser();
  if (user) redirect(target);

  return (
    <AuthPanel
      title={`Join ${SITE.name}`}
      subtitle="Create your account to launch a product and collect upvotes"
    >
      {error ? (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          Sign-up with Google did not complete. Please try again.
        </p>
      ) : null}

      <GoogleButton next={target} />
      <AuthDivider label="or sign up with email" />
      <SignUpForm next={target} />
    </AuthPanel>
  );
}
