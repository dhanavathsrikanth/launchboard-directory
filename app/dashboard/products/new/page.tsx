import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ProductForm } from '@/components/ProductForm';
import { submitProduct } from '@/lib/actions/products';
import { getCurrentUser } from '@/lib/auth/session';
import { getCategories } from '@/lib/db/queries';
import { SITE } from '@/lib/site';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'New launch',
  description: `Submit a product to ${SITE.name}.`,
};

export default async function NewProductPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/sign-in?next=/dashboard/products/new');

  const categories = await getCategories(true);

  return (
    <div className="pt-6 min-[1180px]:pt-0">
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-xs text-gray-400">
        <Link href="/dashboard" className="transition-colors hover:text-gray-700">
          Dashboard
        </Link>
        <span>/</span>
        <span className="text-gray-600">New launch</span>
      </nav>

      <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Submit a launch</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-gray-600">
        Your product goes into the moderation queue and lands on the current week&apos;s board once
        it&apos;s approved. You can edit the details any time from your dashboard.
      </p>

      <div className="mt-6 rounded-2xl border border-gray-200 bg-white/70 p-5 sm:p-7">
        <ProductForm action={submitProduct} mode="create" categories={categories} />
      </div>
    </div>
  );
}
