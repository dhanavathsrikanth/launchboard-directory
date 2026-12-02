import { PageHeading, EmptyState } from '@/components/DirectoryUI';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {pageMetadata,itemList} from '@/lib/seo';
import {StructuredData} from '@/components/StructuredData';
import Link from 'next/link';
import { Icon } from '@/components/Icons';
import { getCategories } from '@/lib/db/queries';
import { SITE } from '@/lib/site';

export const dynamic = 'force-dynamic';

export const metadata=pageMetadata('Software categories and startup products','Find approved AI tools, SaaS and developer products organized by category. Explore product facts and official websites.','/categories');

export default async function CategoriesPage() {
  const categories = await getCategories();

  return (
    <div className="full-width-page"><StructuredData data={itemList(categories.map(c=>({name:c.name,path:"/categories/"+c.slug})),"Software categories")}/>
      <PageHeading title="Categories" description={`${categories.length} categories to explore. Find approved launches organized around the work you need to do.`}/>

      {categories.length === 0 ? (
        <EmptyState title="Categories are getting started" description="Approved product launches will appear here by category." href="/products" label="Browse products"/>
      ) : (
        <div className="grid gap-3 px-7 pb-7 sm:grid-cols-2">
          {categories.map((category) => (
            <Card key={category.id} className="group gap-0 rounded-xl border-slate-200 bg-white p-0 shadow-none transition-colors hover:border-slate-300">
            <Link href={`/categories/${category.slug}`} className="block h-full p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-50 text-gray-500 transition-colors group-hover:bg-gray-900 group-hover:text-white">
                  <Icon name="tag" className="h-4 w-4" />
                </span>
                <span className="text-sm font-semibold text-gray-900">{category.name}</span>
                <Badge variant="secondary" className="ml-auto text-[10px] font-medium tabular-nums">{category.count}</Badge>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-gray-500">{category.blurb}</p>
            </Link></Card>
          ))}
        </div>
      )}
    </div>
  );
}
