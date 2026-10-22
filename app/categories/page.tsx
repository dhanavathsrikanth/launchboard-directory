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
    <div className="pt-6 min-[1180px]:pt-0"><StructuredData data={itemList(categories.map(c=>({name:c.name,path:"/categories/"+c.slug})),"Software categories")}/>
      <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Categories</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-gray-600">
        {categories.length} shelves, ordered alphabetically. Each one lists every approved launch
        filed under it.
      </p>

      {categories.length === 0 ? (
        <p className="mt-8 text-sm text-gray-500">No categories have launches yet.</p>
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/categories/${category.slug}`}
              className="group rounded-2xl border border-gray-200 bg-white/70 p-5 transition-all hover:border-gray-300 hover:bg-white hover:shadow-[0_1px_3px_rgba(0,0,0,0.05)]"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-50 text-gray-500 transition-colors group-hover:bg-gray-900 group-hover:text-white">
                  <Icon name="tag" className="h-4 w-4" />
                </span>
                <span className="text-sm font-semibold text-gray-900">{category.name}</span>
                <span className="ml-auto rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-gray-500">
                  {category.count}
                </span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-gray-500">{category.blurb}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
