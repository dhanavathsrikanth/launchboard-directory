import type { Metadata } from 'next';
import {pageMetadata,itemList,breadcrumbs} from '@/lib/seo';
import {StructuredData} from '@/components/StructuredData';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ProductRow } from '@/components/ProductRow';
import { getCurrentUser } from '@/lib/auth/session';
import { getCategoryBySlug, getCategories, listProducts } from '@/lib/db/queries';
import { SITE } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = (await getCategories(true)).find(c=>c.slug===slug);
  if (!category) return { title: 'Category not found' };
  return pageMetadata(`${category.name} software and startup products`,category.blurb||`Find approved ${category.name} products. Compare descriptions, pricing and official websites.`,`/categories/${category.slug}`);
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  const user = await getCurrentUser();
  const products = await listProducts({ category: category.slug, userId: user?.id });

  return (
    <div className="pt-6 min-[1180px]:pt-0"><StructuredData data={breadcrumbs([{name:"Home",path:"/"},{name:"Categories",path:"/categories"},{name:category.name,path:"/categories/"+category.slug}])}/><StructuredData data={itemList(products.map(p=>({name:p.name,path:"/products/"+p.slug})),category.name+" products")}/>
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-xs text-gray-400">
        <Link href="/categories" className="transition-colors hover:text-gray-700">
          Categories
        </Link>
        <span>/</span>
        <span className="text-gray-600">{category.name}</span>
      </nav>

      <h1 className="text-2xl font-semibold tracking-tight text-gray-900">{category.name} software and products</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-gray-600">
        {category.blurb} {products.length} product{products.length === 1 ? '' : 's'} listed.
      </p>

      <section className="mt-6 rounded-xl border border-gray-200 p-5"><h2 className="text-sm font-semibold">How to compare {category.name} products</h2><p className="muted mt-2">Use these approved listings to identify products for your workflow. Compare the description and pricing model, then check current features and platform support on the official website. Community votes show activity; they are not an independent quality assessment.</p><div className="mt-3 flex flex-wrap gap-3 text-xs"><Link href="/products">All startup products →</Link><Link href="/blog/writing-a-product-page">What a useful product listing tells you →</Link></div></section>
      <div className="mt-6 flex flex-col bg-transparent">
        {products.length ? (
          products.map((product, index) => (
            <ProductRow
              key={product.id}
              product={product}
              rank={index + 1}
              isAuthed={Boolean(user)}
            />
          ))
        ) : (
          <p className="border-b border-gray-200 px-4 py-12 text-center text-sm text-gray-500">
            No approved launches in this category yet.
          </p>
        )}
      </div>
    </div>
  );
}
