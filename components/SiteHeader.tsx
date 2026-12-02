"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Package, Bell, Settings, LogOut, Plus, Menu, ArrowUpRight, UserRound, ShieldCheck } from 'lucide-react';
import { Logo } from './Logo';
import { SIDEBAR_NAV } from '@/lib/site';
import type { SessionUser } from '@/lib/auth/session';
import { signOutAction } from '@/lib/actions/auth';
import { Button } from './ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetTrigger } from './ui/sheet';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu';

function initials(name:string) { return name.split(/\s+/).filter(Boolean).slice(0,2).map(part=>part[0]?.toUpperCase()??'').join('')||'U'; }
export function SiteHeader({user,isAdmin}:{user:SessionUser|null;isAdmin:boolean}) {
 const [open,setOpen]=useState(false);
 const [failedImage,setFailedImage]=useState('');
 const pathname=usePathname();
 useEffect(()=>setOpen(false),[pathname]);
 const active=(href:string)=>pathname===href||(href==='/dashboard/products'&&pathname.startsWith('/dashboard/products/'));
 const profile=user?<DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="icon" aria-label="Open account menu" className="overflow-hidden rounded-xl bg-white">
   {user.image&&failedImage!==user.image?<img src={user.image} alt="" className="size-full object-cover" onError={()=>setFailedImage(user.image!)}/>:<span className="grid size-full place-items-center bg-slate-800 text-[11px] font-semibold text-white">{initials(user.name)}</span>}
 </Button></DropdownMenuTrigger><DropdownMenuContent align="end" className="w-56 bg-white">
   <DropdownMenuLabel className="min-w-0"><span className="block truncate text-xs">{user.name}</span><span className="mt-1 block truncate text-[10px] font-normal text-slate-400">Your maker workspace</span></DropdownMenuLabel><DropdownMenuSeparator/>
   {[[LayoutDashboard,'Dashboard','/dashboard'],[Package,'My products','/dashboard/products'],[Bell,'Notifications','/dashboard/notifications'],[UserRound,'Profile','/dashboard/profile'],[Settings,'Settings','/dashboard/settings']].map(([EntryIcon,label,href])=>{const ItemIcon=EntryIcon as typeof LayoutDashboard;return <DropdownMenuItem asChild key={String(href)}><Link href={String(href)} className="gap-2 text-xs"><ItemIcon className="size-3.5"/>{String(label)}</Link></DropdownMenuItem>;})}
   {isAdmin&&<DropdownMenuItem asChild><Link href="/admin" className="gap-2 text-xs"><ShieldCheck className="size-3.5"/>Administration</Link></DropdownMenuItem>}
   <DropdownMenuSeparator/><form action={signOutAction}><DropdownMenuItem asChild><button type="submit" className="w-full gap-2 text-xs"><LogOut className="size-3.5"/>Sign out</button></DropdownMenuItem></form>
 </DropdownMenuContent></DropdownMenu>:<Button asChild variant="outline" size="sm"><Link href="/auth/sign-in">Sign in</Link></Button>;
 return <header className="directory-header"><div className="w-full"><div className="relative flex items-center justify-between gap-3">
   <Link aria-label="Home" href="/" className="shrink-0"><Logo/></Link>
   <div className="hidden items-center gap-3 min-[1180px]:flex"><Button asChild size="sm" className="rounded-xl"><Link href="/dashboard/products/new"><Plus className="size-3.5"/>New launch</Link></Button>{profile}</div>
   <div className="flex items-center gap-2 min-[1180px]:hidden">{profile}<Sheet open={open} onOpenChange={setOpen}><SheetTrigger asChild><Button variant="outline" size="icon" aria-label="Open navigation menu" className="rounded-xl bg-white"><Menu className="size-5"/></Button></SheetTrigger>
     <SheetContent className="w-[min(340px,90vw)] gap-0 bg-white p-0"><SheetHeader className="border-b px-5 py-5 pr-12"><SheetTitle className="text-base">Explore Launchboard</SheetTitle><SheetDescription className="text-xs">Discover products and manage your launches.</SheetDescription></SheetHeader>
       <nav aria-label="Mobile navigation" className="min-h-0 flex-1 overflow-y-auto p-4">{SIDEBAR_NAV.map(group=><div key={group.title} className="mb-5"><p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{group.title}</p>{group.links.map(link=><Link key={link.href} href={link.href} aria-current={active(link.href)?'page':undefined} onClick={()=>setOpen(false)} className={`mb-1 flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm ${active(link.href)?'bg-slate-100 font-medium text-slate-900':'text-slate-600 hover:bg-slate-50'}`}>{link.label}<ArrowUpRight className="size-3.5 text-slate-400"/></Link>)}</div>)}{isAdmin&&<Link href="/admin" onClick={()=>setOpen(false)} className="flex items-center gap-2 px-3 text-sm text-slate-600"><ShieldCheck className="size-4"/>Administration</Link>}</nav>
       <div className="border-t p-4"><Button asChild className="w-full"><Link href="/dashboard/products/new" onClick={()=>setOpen(false)}><Plus className="size-4"/>Launch your product</Link></Button></div>
     </SheetContent>
   </Sheet></div>
 </div></div></header>;
}
