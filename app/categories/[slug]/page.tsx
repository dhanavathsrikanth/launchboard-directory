import { PageHeading, EmptyState } from '@/components/DirectoryUI';
import { Card, CardContent } from '@/components/ui/card';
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
  params,searchParams,
}: {
  searchParams:Promise<Record<string,string>>;
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page=Math.max(1,Math.min(10000,parseInt((await searchParams).page??'1')||1));
  const category = (await getCategories(true)).find(c=>c.slug===slug);
  if (!category) return { title: 'Category not found' };
  const metadata=pageMetadata(`${category.name} software and startup products`,category.blurb||`Find approved ${category.name} products. Compare descriptions, pricing and official websites.`,`/categories/${category.slug}${page>1?'?page='+page:''}`);
  return category.count?metadata:{...metadata,robots:{index:false,follow:true}};
}

export default async function CategoryPage({ params,searchParams }: { params: Promise<{ slug: string }>;searchParams:Promise<Record<string,string>> }) {
  const { slug } = await params;
  const page=Math.max(1,Math.min(10000,parseInt((await searchParams).page??'1')||1));
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  const user = await getCurrentUser();
  const products = await listProducts({ category: category.slug, userId: user?.id,limit:25,offset:(page-1)*24 });
  const hasMore=products.length>24;products.splice(24);

  return (
    <div className="full-width-page"><StructuredData data={breadcrumbs([{name:"Home",path:"/"},{name:"Categories",path:"/categories"},{name:category.name,path:"/categories/"+category.slug}])}/><StructuredData data={itemList(products.map(p=>({name:p.name,path:"/products/"+p.slug})),category.name+" products")}/>
      <PageHeading title={`${category.name} software and products`} description={`${category.blurb} ${products.length} ${products.length === 1 ? 'product' : 'products'} listed.`}/>

      <Card className="mx-7 gap-0 rounded-xl border-slate-200 bg-white p-5 shadow-none"><h2 className="text-sm font-semibold">How to compare {category.name} products</h2><p className="muted mt-2">Use these approved listings to identify products for your workflow. Compare the description and pricing model, then check current features and platform support on the official website. Community votes show activity; they are not an independent quality assessment.</p><div className="mt-3 flex flex-wrap gap-3 text-xs"><Link href="/products">All startup products →</Link><Link href="/blog/writing-a-product-page">What a useful product listing tells you →</Link></div></Card>
      <div className="mt-6 flex flex-col bg-transparent">
        {products.length ? (
          products.map((product, index) => (
            <ProductRow
              key={product.id}
              product={product}
              rank={index + 1}
              isAuthed={Boolean(user)}
              surface="category_hub"
              context={category.slug}
            />
          ))
        ) : (
          <EmptyState title="No launches in this category yet" description="Browse the full directory or submit a product for review." href="/products" label="Browse all products"/>
        )}
      </div><nav aria-label="Category pages" className="flex justify-between p-7 text-sm">{page>1?<Link href={`?page=${page-1}`}>← Previous products</Link>:<span/>}{hasMore&&<Link href={`?page=${page+1}`}>More products →</Link>}</nav>
    </div>
  );
}
