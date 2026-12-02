'use client';
import { useRouter } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export function AdminStatusTabs({value,basePath,items,children}:{value:string;basePath:string;items:{value:string;label:string;count:number}[];children:React.ReactNode}){
  const router=useRouter();
  return <Tabs value={value} onValueChange={next=>router.push(`${basePath}?filter=${next}`)} className="gap-0"><div className="overflow-x-auto overflow-y-hidden border-b border-border px-5 pt-3 pb-1"><TabsList variant="line" className="h-12 min-w-max gap-6">{items.map(item=><TabsTrigger key={item.value} value={item.value} className="gap-2 px-0 text-xs">{item.label}<span className="rounded bg-slate-100 px-1.5 py-0.5 tabular-nums text-[10px] text-slate-500">{item.count}</span></TabsTrigger>)}</TabsList></div><TabsContent value={value} className="m-0">{children}</TabsContent></Tabs>;
}
