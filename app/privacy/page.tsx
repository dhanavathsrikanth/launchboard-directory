import { PageBreadcrumbs } from '@/components/PageBreadcrumbs';
import {pageMetadata} from '@/lib/seo';
import type { Metadata } from 'next';
import { SITE } from '@/lib/site';

// The shared shell reads the session cookie, so this page is never prerendered.
export const dynamic = 'force-dynamic';

export const metadata=pageMetadata('Privacy policy','What data Launchboard stores and why.','/privacy');

export default function PrivacyPage() {
  return (
    <div className="pt-6 max-w-2xl min-[1180px]:pt-0">
      <PageBreadcrumbs title="Privacy policy"/>
      <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Privacy Policy</h1>
      <p className="mt-2 text-xs text-gray-400">Last updated: {new Date().getFullYear()}</p>

      <div className="mt-6 space-y-5 text-sm leading-relaxed text-gray-600">
        <section>
          <h2 className="text-base font-semibold text-gray-900">What we store</h2>
          <p className="mt-1.5">
            Accounts are handled by Neon Auth (managed Better Auth). We store your name and email
            address, plus the products, votes, comments, reviews, profile details, preferences, and placement requests you create on {SITE.name}. Passwords are
            handled by the auth provider.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-gray-900">Cookies</h2>
          <p className="mt-1.5">
            Essential session cookies keep you signed in. A separate first-party visitor cookie helps count product views and website clicks once per visitor per day. Event records contain a hashed visitor identifier. See the cookie policy for details.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-gray-900">What is public</h2>
          <p className="mt-1.5">
            Your display name appears next to reviews you write and launches you submit. Product
            pages, upvote counts and reviews are public and may be served through our API,
            markdown twins and llms.txt index. Your email address is never shown publicly.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-gray-900">Deleting your data</h2>
          <p className="mt-1.5">
            You can delete any product you own from your dashboard, which also removes its votes and
            reviews. To delete your account entirely, email{' '}
            <a className="underline decoration-gray-300 underline-offset-2" href={`mailto:${SITE.email}`}>
              {SITE.email}
            </a>{' '}
            and we will remove the account and its associated rows.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-gray-900">Processors</h2>
          <p className="mt-1.5">
            Data is stored in a Neon Postgres database and authentication runs on Neon Auth. No
            analytics scripts or advertising networks are loaded on this site.
          </p>
        </section>
      </div>
    </div>
  );
}
