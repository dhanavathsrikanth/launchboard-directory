import { EmptyState } from '@/components/DirectoryUI';
import Link from 'next/link';
import { ProductRow } from './ProductRow';
import { WeekTabs } from './WeekTabs';
import type { BoardProduct } from '@/lib/db/queries';
import { weekLongLabel, weekRange, type Week } from '@/lib/weeks';

export function Leaderboard({
  week,
  weeks,
  products,
  isAuthed,
}: {
  week: Week;
  weeks: Week[];
  products: BoardProduct[];
  isAuthed: boolean;
}) {
  return (
    <section>
      <div className="sr-only">
        <h2 className="text-2xl font-semibold tracking-tight text-gray-900">
          {weekLongLabel(week)} launches
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-gray-600">
          {weekRange(week)} · ranked by upvotes. Premium launches sit at the top of the board. Open
          a product for the full write-up, maker, pricing and the canonical dofollow website link.
        </p>
      </div>

      <p className="sr-only">
        {weekLongLabel(week)} board: {products.length} live{' '}
        {products.length === 1 ? 'product' : 'products'}
        {products.length > 0 ? `, led by ${products[0].name}` : ''}.
      </p>

      <div className="mt-0 min-[1180px]:mt-6">
        <WeekTabs weeks={weeks} current={week} label={weekLongLabel(week)} />
      </div>

      <div className="flex flex-col bg-transparent">
        {products.length === 0 ? (
          <div className="border-b border-gray-200 px-4 py-14 text-center">
            <p className="text-sm font-medium text-gray-900">No launches on this board yet.</p>
            <p className="mx-auto mt-1.5 max-w-sm text-xs text-gray-500">
              Be the first to ship here — submit your product and it joins the current week once
              it&apos;s approved.
            </p>
            <Link
              href="/dashboard/products/new"
              className="mt-4 inline-flex h-8 items-center justify-center gap-2 rounded-xl bg-gray-900 px-3 text-xs font-medium text-gray-50 transition-all hover:bg-gray-800 hover:ring-4 hover:ring-gray-200"
            >
              Submit a launch
            </Link>
          </div>
        ) : (
          products.map((product, i) => (
            <ProductRow
              key={product.id}
              product={product}
              rank={i + 1}
              isAuthed={isAuthed}
              surface="weekly_board"
              context={`${week.year}-w${week.week}`}
            />
          ))
        )}
      </div>

      <div className="border-t border-dashed border-gray-200 px-4 py-4 text-center text-xs leading-relaxed text-gray-500">
        Reading as an agent?{' '}
        <Link
          href="/llms.txt"
          className="font-medium text-gray-800 underline decoration-gray-300 underline-offset-2 hover:text-gray-900 hover:decoration-gray-700"
        >
          llms.txt
        </Link>{' '}
        ·{' '}
        <Link
          href="/openapi.json"
          className="font-medium text-gray-800 underline decoration-gray-300 underline-offset-2 hover:text-gray-900 hover:decoration-gray-700"
        >
          OpenAPI
        </Link>
        .
      </div>
    </section>
  );
}
