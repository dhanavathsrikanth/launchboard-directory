import { PageBreadcrumbs } from '@/components/PageBreadcrumbs';
import {pageMetadata} from '@/lib/seo';
import type { Metadata } from 'next';
import { SITE } from '@/lib/site';

// The shared shell reads the session cookie, so this page is never prerendered.
export const dynamic = 'force-dynamic';

export const metadata=pageMetadata('Terms of service','The terms that apply to using Launchboard.','/terms');

export default function TermsPage() {
  return (
    <div className="prose-sm pt-6 max-w-2xl min-[1180px]:pt-0">
      <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Terms of Service</h1>
      <p className="mt-2 text-xs text-gray-400">Last updated: {new Date().getFullYear()}</p>

      <div className="mt-6 space-y-5 text-sm leading-relaxed text-gray-600">
        <section>
          <h2 className="text-base font-semibold text-gray-900">1. Using the service</h2>
          <p className="mt-1.5">
            {SITE.name} is a directory of products launched by independent makers. You may browse
            the board without an account. Voting, reviewing and submitting a launch require an
            account, and you are responsible for the accuracy of what you publish.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-gray-900">2. Launches and moderation</h2>
          <p className="mt-1.5">
            Submissions are reviewed before they appear on a board. We may reject or remove a launch
            that is spam, a duplicate, misleading, or unrelated to the category it was filed under.
            You must own or be authorised to promote the product you submit.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-gray-900">3. Votes and reviews</h2>
          <p className="mt-1.5">
            One vote per account per launch, and one review per account per product. Manipulating
            votes with multiple accounts, automation or paid engagement is not allowed and will
            result in removal of the votes and suspension of the account.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-gray-900">4. Content you post</h2>
          <p className="mt-1.5">
            You keep ownership of the text and logos you submit. By publishing them you grant us a
            non-exclusive licence to display them on the site, in feeds, and in machine-readable
            representations such as our API and llms.txt.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-gray-900">5. Availability</h2>
          <p className="mt-1.5">
            The service is provided as is. We aim to keep the board available and accurate, but we
            do not guarantee uninterrupted access or that a listing will remain ranked in any
            particular position.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-gray-900">6. Contact</h2>
          <p className="mt-1.5">
            Questions about these terms go to{' '}
            <a className="underline decoration-gray-300 underline-offset-2" href={`mailto:${SITE.email}`}>
              {SITE.email}
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
