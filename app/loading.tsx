import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
  return <div className="space-y-6 px-5 py-8" role="status" aria-label="Loading page"><span className="sr-only">Loading page…</span><div className="space-y-3"><Skeleton className="h-3 w-32"/><Skeleton className="h-8 w-3/4"/><Skeleton className="h-3 w-full"/><Skeleton className="h-3 w-2/3"/></div><div className="grid grid-cols-2 gap-3"><Skeleton className="h-24 rounded-xl"/><Skeleton className="h-24 rounded-xl"/></div>{[0,1,2].map(row=><div key={row} className="flex items-center gap-4 rounded-xl border border-slate-100 bg-white p-4"><Skeleton className="size-10 rounded-lg"/><div className="flex-1 space-y-2"><Skeleton className="h-3 w-1/2"/><Skeleton className="h-3 w-4/5"/></div></div>)}</div>;
}
