import Link from 'next/link';
import { SITE } from '@/lib/site';

export default function NotFound() {
  return (
    <div className="pt-10 min-[1180px]:pt-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-gray-900">
        This page did not launch
      </h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-gray-600">
        The page you were looking for does not exist on {SITE.name} — it may have been removed, or
        the link was mistyped.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link
          href="/"
          className="inline-flex h-9 items-center justify-center rounded-xl bg-gray-900 px-4 text-sm font-medium text-gray-50 transition-all hover:bg-gray-800"
        >
          Back to the board
        </Link>
        <Link
          href="/products"
          className="inline-flex h-9 items-center justify-center rounded-xl border border-gray-200 bg-white px-4 text-sm font-medium text-gray-900 transition-colors hover:bg-gray-50"
        >
          Browse products
        </Link>
      </div>
    </div>
  );
}
