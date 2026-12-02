import { PageBreadcrumbs } from '@/components/PageBreadcrumbs';
import { pageMetadata } from '@/lib/seo';
import { verifyUnsubscribeToken } from '@/lib/newsletter';
import { sql } from '@/lib/db';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata(
  'Unsubscribe from Newsletter',
  'Manage your Launchboard newsletter preferences or unsubscribe.',
  '/newsletter/unsubscribe'
);

interface Props {
  searchParams: Promise<{ email?: string; token?: string }>;
}

export default async function UnsubscribePage({ searchParams }: Props) {
  const { email, token } = await searchParams;
  let success = false;
  let error = '';

  if (email && token) {
    const valid = verifyUnsubscribeToken(email, token);
    if (!valid) {
      error = 'Invalid or expired unsubscribe link.';
    } else {
      try {
        await sql`delete from subscribers where lower(email) = lower(${email})`;
        success = true;
      } catch {
        error = 'Could not update your subscription. Please try again.';
      }
    }
  }

  return (
    <div className="pt-8 max-w-xl mx-auto text-center pb-20">
      <PageBreadcrumbs title="Unsubscribe"/>
      
      <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-xs text-left">
        <h1 className="text-xl font-bold text-gray-900">Newsletter Subscription</h1>
        
        {success ? (
          <div className="mt-4">
            <div className="rounded-lg bg-emerald-50 border border-emerald-100 p-4 text-emerald-800 text-sm">
              <strong>You have been unsubscribed.</strong>
              <p className="mt-1 text-xs text-emerald-700">
                {email} will no longer receive daily or weekly digests from Launchboard.
              </p>
            </div>
            <p className="mt-6 text-xs text-gray-500">
              Unsubscribed by mistake? You can always resubscribe anytime from our <Link href="/newsletter" className="text-blue-600 underline">newsletter page</Link>.
            </p>
            <div className="mt-6">
              <Link href="/" className="button-secondary text-xs px-4 py-2 inline-block">
                Return to Homepage
              </Link>
            </div>
          </div>
        ) : error ? (
          <div className="mt-4">
            <div className="rounded-lg bg-rose-50 border border-rose-100 p-4 text-rose-800 text-sm">
              {error}
            </div>
            <div className="mt-6">
              <Link href="/newsletter" className="text-blue-600 text-xs underline">
                Go to Newsletter page
              </Link>
            </div>
          </div>
        ) : (
          <form method="post" action="/api/newsletter/unsubscribe" className="mt-4 space-y-4">
            <p className="text-sm text-gray-600">
              Enter your email address below to unsubscribe from all Launchboard digests:
            </p>
            <div>
              <input
                type="email"
                name="email"
                defaultValue={email || ''}
                required
                placeholder="your-email@example.com"
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm text-gray-900"
              />
            </div>
            <button
              type="submit"
              className="button-primary text-xs font-medium py-2 px-4 rounded-lg bg-rose-600 hover:bg-rose-700 text-white"
            >
              Confirm Unsubscribe
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
