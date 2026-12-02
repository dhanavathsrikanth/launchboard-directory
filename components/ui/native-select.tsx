import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Native select keeps GET filters, browser autofill and keyboard behavior intact. */
function NativeSelect({ className, wrapperClassName, children, ...props }: React.ComponentProps<'select'> & { wrapperClassName?: string }) {
  return <span data-slot="native-select-wrapper" className={cn('relative block w-full min-w-0', wrapperClassName)}>
    <select data-slot="native-select" className={cn('h-9 w-full min-w-0 appearance-none rounded-md border border-input bg-white py-2 pr-8 pl-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-50',className)} {...props}>{children}</select>
    <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 text-slate-400"/>
  </span>;
}
export { NativeSelect };
