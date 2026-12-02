'use client';

import { useState, type ReactNode } from 'react';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';

export function CatalogFilters({
  activeCount,
  children,
}: {
  activeCount: number;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(activeCount > 0);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between sm:hidden">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
        >
          <SlidersHorizontal className="size-3.5 text-gray-500" aria-hidden="true" />
          <span>{open ? 'Hide filters' : 'More filters'}</span>
          {activeCount > 0 && (
            <span className="rounded-full bg-gray-900 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
              {activeCount}
            </span>
          )}
          <ChevronDown
            className={`size-3.5 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className={open ? 'space-y-4' : 'hidden space-y-4 sm:block'}>{children}</div>
    </div>
  );
}
