'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRightLeft, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ProductOption {
  slug: string;
  name: string;
  category?: string;
}

interface Props {
  products: ProductOption[];
  currentA?: string;
  currentB?: string;
}

export function ComparisonPicker({ products, currentA = '', currentB = '' }: Props) {
  const router = useRouter();
  const [slugA, setSlugA] = useState(currentA);
  const [slugB, setSlugB] = useState(currentB);

  function handleSwap() {
    const temp = slugA;
    setSlugA(slugB);
    setSlugB(temp);
  }

  function handleCompare(event: React.FormEvent) {
    event.preventDefault();
    if (!slugA || !slugB || slugA === slugB) return;
    router.push(`/compare/${slugA}-vs-${slugB}`);
  }

  return (
    <form onSubmit={handleCompare} className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
      <div className="flex items-center gap-2 mb-3">
        <Search className="size-4 text-blue-600" />
        <h3 className="text-sm font-semibold text-gray-900">Compare Any Two Products</h3>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="w-full sm:flex-1">
          <label className="sr-only">Product A</label>
          <select
            value={slugA}
            onChange={e => setSlugA(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-900 focus:border-blue-600 focus:outline-hidden"
          >
            <option value="">Select first product…</option>
            {products.map(p => (
              <option key={p.slug} value={p.slug} disabled={p.slug === slugB}>
                {p.name} {p.category ? `(${p.category})` : ''}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleSwap}
          title="Swap products"
          className="rounded-lg border border-gray-200 bg-gray-50 p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors"
        >
          <ArrowRightLeft className="size-4" />
        </button>

        <div className="w-full sm:flex-1">
          <label className="sr-only">Product B</label>
          <select
            value={slugB}
            onChange={e => setSlugB(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-900 focus:border-blue-600 focus:outline-hidden"
          >
            <option value="">Select second product…</option>
            {products.map(p => (
              <option key={p.slug} value={p.slug} disabled={p.slug === slugA}>
                {p.name} {p.category ? `(${p.category})` : ''}
              </option>
            ))}
          </select>
        </div>

        <Button
          type="submit"
          disabled={!slugA || !slugB || slugA === slugB}
          className="w-full sm:w-auto text-xs font-medium px-5 py-2 button-primary disabled:opacity-40"
        >
          Compare Now
        </Button>
      </div>
    </form>
  );
}
