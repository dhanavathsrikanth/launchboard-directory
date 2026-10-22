import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { moderateProduct } from '@/lib/actions/products';
import { getCurrentUser, isAdmin } from '@/lib/auth/session';
import { getPendingProducts } from '@/lib/db/queries';
import { SITE } from '@/lib/site';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Moderation queue',
  description: `Review pending launches on ${SITE.name}.`,
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/sign-in?next=/admin');
  if (!isAdmin(user)) redirect('/dashboard');

  const pending = await getPendingProducts();

  return (
    <div className="pt-6 min-[1180px]:pt-0">
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-xs text-gray-400">
        <Link href="/dashboard" className="transition-colors hover:text-gray-700">
          Dashboard
        </Link>
        <span>/</span>
        <span className="text-gray-600">Moderation</span>
      </nav>

      <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Moderation queue</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-gray-600">
        {pending.length} submission{pending.length === 1 ? '' : 's'} waiting. Approving a product
        places it on the current week&apos;s board; rejecting keeps it off every public surface.
      </p>

      {pending.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-6">
          <p className="text-sm font-medium text-gray-900">Queue is empty.</p>
          <p className="mt-1.5 text-sm text-gray-600">Nothing to review right now.</p>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {pending.map((product) => (
            <li
              key={product.id}
              className="rounded-2xl border border-gray-200 bg-white/70 p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-start gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={product.logoUrl}
                  alt=""
                  width={44}
                  height={44}
                  className="h-11 w-11 shrink-0 rounded-lg object-cover ring-1 ring-black/5"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900">{product.name}</p>
                  <p className="mt-0.5 text-sm text-gray-600">{product.tagline}</p>
                  <p className="mt-1 text-xs text-gray-400">
                    {(product as { makerName?: string | null }).makerName ?? 'Unknown maker'} ·{' '}
                    <a
                      href={(product as { website?: string }).website ?? '#'}
                      target="_blank"
                      rel="noopener nofollow ugc"
                      className="underline decoration-gray-300 underline-offset-2 hover:text-gray-700"
                    >
                      visit site
                    </a>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <form action={moderateProduct}>
                    <input type="hidden" name="productId" value={product.id} />
                    <input type="hidden" name="action" value="approve" />
                    <button
                      type="submit"
                      className="inline-flex h-9 items-center justify-center rounded-xl bg-emerald-600 px-3 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
                    >
                      Approve
                    </button>
                  </form>
                  <form action={moderateProduct}>
                    <input type="hidden" name="productId" value={product.id} />
                    <input type="hidden" name="action" value="reject" />
                    <button
                      type="submit"
                      className="inline-flex h-9 items-center justify-center rounded-xl border border-gray-200 bg-white px-3 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
                    >
                      Reject
                    </button>
                  </form>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-8 text-xs text-gray-400">
        Access is granted by <code className="rounded bg-gray-100 px-1 py-0.5">ADMIN_EMAILS</code> in{' '}
        <code className="rounded bg-gray-100 px-1 py-0.5">.env.local</code>, or by a{' '}
        <code className="rounded bg-gray-100 px-1 py-0.5">role = &apos;admin&apos;</code> on the
        auth user.
      </p>
    </div>
  );
}
