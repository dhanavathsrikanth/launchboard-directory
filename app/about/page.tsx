import { PageBreadcrumbs } from '@/components/PageBreadcrumbs';
import {pageMetadata} from '@/lib/seo';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Icon } from '@/components/Icons';
import { getSiteStats } from '@/lib/db/queries';
import { SITE } from '@/lib/site';

export const dynamic = 'force-dynamic';

export const metadata=pageMetadata('About Launchboard','How the startup product directory, editorial review and weekly launch boards work.','/about');

export default async function AboutPage() {
  const stats = await getSiteStats();

  return (
    <div className="pt-6 min-[1180px]:pt-0">
      <PageBreadcrumbs title="About"/>
      <h1 className="text-2xl font-semibold tracking-tight text-gray-900">About {SITE.name}</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-gray-600">
        {SITE.name} is a weekly launch board for indie makers. Products are submitted by their
        makers, reviewed by a human, and then ranked by community upvotes for the ISO week they go
        live in. Every launch keeps a permanent, indexable product page with structured data and a
        canonical dofollow link back to the maker&apos;s site.
      </p>

      <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Products', value: stats.products },
          { label: 'Makers', value: stats.makers },
          { label: 'Upvotes', value: stats.upvotes },
          { label: 'Reviews', value: stats.reviews },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-gray-200 bg-white/70 p-4">
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
              {stat.label}
            </dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums text-gray-900">
              {stat.value.toLocaleString()}
            </dd>
          </div>
        ))}
      </dl>

      <section className="mt-10">
        <h2 className="text-lg font-semibold tracking-tight text-gray-900">How a launch works</h2>
        <ol className="mt-4 space-y-3">
          {[
            {
              title: 'Submit',
              body: 'Create an account and file your product with a name, tagline, website, logo and at least one category.',
            },
            {
              title: 'Review',
              body: 'A moderator checks the submission for spam and duplicates. Approved products join the current week.',
            },
            {
              title: 'Get upvotes',
              body: 'The board ranks launches by real, one-per-account upvotes until the week closes.',
            },
            {
              title: 'Stay discoverable',
              body: 'Your product page, markdown twin and structured data stay live and citable after the week ends.',
            },
          ].map((step, index) => (
            <li key={step.title} className="flex gap-3 rounded-xl border border-gray-200 bg-white/70 p-4">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-900 text-xs font-semibold text-white">
                {index + 1}
              </span>
              <div>
                <p className="text-sm font-semibold text-gray-900">{step.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-gray-600">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="contact" className="mt-10 rounded-2xl border border-gray-200 bg-white/70 p-6">
        <h2 className="text-lg font-semibold tracking-tight text-gray-900">Get in touch</h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-gray-600">
          Questions about the board, premium placement, or a product that needs fixing? Email us.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href={`mailto:${SITE.email}`}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 text-sm font-medium text-gray-50 transition-all hover:bg-gray-800"
          >
            {SITE.email}
            <Icon name="external" className="h-4 w-4" />
          </a>
          <Link
            href="/dashboard/products/new"
            className="inline-flex h-9 items-center justify-center rounded-xl border border-gray-200 bg-white px-4 text-sm font-medium text-gray-900 transition-colors hover:bg-gray-50"
          >
            Submit a launch
          </Link>
        </div>
      </section>
    </div>
  );
}
