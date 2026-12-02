import {getSubmissionVersion} from '@/lib/product-revisions';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ProductForm } from '@/components/ProductForm';
import {ListingBadge} from '@/components/ListingBadge';
import { deleteProduct, updateProduct } from '@/lib/actions/products';
import { getCurrentUser } from '@/lib/auth/session';
import { getProductById, getCategories } from '@/lib/db/queries';
import { sql } from '@/lib/db';
import { SITE } from '@/lib/site';
import { getExtra } from '@/lib/directory-data';
import { getLaunchWeekOptions } from '@/lib/db/launch-capacity';
import { getReadinessAudit } from '@/lib/agent-telemetry-db';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Edit product',
  description: `Edit a product on ${SITE.name}.`,
};

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const user = await getCurrentUser();
  if (!user) redirect(`/auth/sign-in?next=/dashboard/products/${id}/edit`);

  const submission=await getSubmissionVersion(id);
  if (!submission) notFound();
  const {product}=submission;
  if (product.makerId !== user.id) {
    redirect('/dashboard');
  }

  return (
    <div className="pt-6 min-[1180px]:pt-0">
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-xs text-gray-400">
        <Link href="/dashboard" className="transition-colors hover:text-gray-700">
          Dashboard
        </Link>
        <span>/</span>
        <span className="truncate text-gray-600">{product.name}</span>
      </nav>

      <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Edit {product.name}</h1>
      <p className="mt-2 text-sm text-gray-600">
        Slug: <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">/{product.slug}</code> ·
        Status: <span className="font-medium">{product.status}</span>
      </p>

      {submission.published.status==='approved'&&<p className="mt-4 text-sm text-slate-600">Your approved listing stays live while updates are reviewed.</p>}<div className="mt-6 rounded-2xl border border-gray-200 bg-white/70 p-5 sm:p-7">
        <ProductForm
          launchWeeks={submission.published.status==='approved'?[]:await getLaunchWeekOptions()}
          categories={await getCategories(true)}
          selectedCategoryIds={submission.categoryIds}
          extra={submission.extra}
          action={updateProduct}
          mode="edit"
          product={{
            id: product.id,
            status: product.status,
            name: product.name,
            tagline: product.tagline,
            description: product.description,
            website: product.website,
            logoUrl: product.logoUrl,
            pricingType: product.pricingType,
          }}
        />
      </div>

      {product.status==='approved'&&<ListingBadge name={product.name} slug={product.slug} origin={SITE.url} website={product.website} readinessScore={(await getReadinessAudit(product.id))?.totalScore ?? null}/>}
      <form
        action={deleteProduct}
        className="mt-6 rounded-2xl border border-red-200 bg-red-50/60 p-5 sm:p-7"
      >
        <input type="hidden" name="productId" value={product.id} />
        <h2 className="text-sm font-semibold text-red-900">Delete this product</h2>
        <p className="mt-1 text-xs text-red-700">
          Removes the product, its launch history, votes and reviews. This cannot be undone.
        </p>
        <button
          type="submit"
          className="mt-3 inline-flex h-9 items-center justify-center rounded-xl border border-red-300 bg-white px-3 text-sm font-medium text-red-700 transition-colors hover:bg-red-100"
        >
          Delete permanently
        </button>
      </form>
    </div>
  );
}
