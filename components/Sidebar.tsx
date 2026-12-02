'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Icon, type IconName } from './Icons';
import { SIDEBAR_NAV, type NavLink } from '@/lib/site';
import type { SessionUser } from '@/lib/auth/session';
import { Home, Tags, FolderOpen, Megaphone, LayoutDashboard, Package, ChartNoAxesColumn, Flame, UserRound, Settings2, ListChecks, ArrowUpRight } from 'lucide-react';
import styles from './Sidebar.module.css';

const PANEL_ICONS: Record<string, typeof Home> = {'/':Home,'/products':Tags,'/directories':FolderOpen,'/pricing':Megaphone,'/dashboard':LayoutDashboard,'/dashboard/products':Package,'/dashboard/analytics':ChartNoAxesColumn,'/dashboard/streaks':Flame,'/dashboard/profile':UserRound,'/dashboard/settings':Settings2,'/dashboard/directory-submissions':ListChecks};

const NAV_ICONS: Record<string, IconName> = {
  '/': 'home',
  '/products': 'grid',
  '/categories': 'tag',
  '/pricing': 'dollar',
  '/about': 'list',
  '/dashboard': 'dashboard',
  '/dashboard/products/new': 'plus',
  '/dashboard/products': 'grid',
  '/dashboard/analytics': 'chart',
  '/dashboard/directory-submissions': 'list',
  '/dashboard/streaks': 'zap',
  '/dashboard/profile': 'user',
  '/dashboard/settings': 'settings',
};

function NavItem({ link }: { link: NavLink }) {
  const icon = (NAV_ICONS[link.href] ?? 'list') as IconName;
  const pathname=usePathname();
  const PanelIcon=PANEL_ICONS[link.href];

  return (
    <Link
      href={link.href}
      aria-current={pathname===link.href||(link.href==='/dashboard/products'&&pathname.startsWith('/dashboard/products/'))?'page':undefined}
      className="group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-gray-700 transition-all hover:bg-white hover:text-gray-900 hover:shadow-[0_1px_3px_rgba(0,0,0,0.05)] hover:ring-1 hover:ring-black/5"
    >
      {PanelIcon ? <PanelIcon className="h-[18px] w-[18px] shrink-0 text-gray-400" strokeWidth={1.7}/> : <Icon
        name={icon}
        className="h-[18px] w-[18px] shrink-0 text-gray-400 transition-colors group-hover:text-gray-900"
      />}
      <span className="min-w-0 flex-1 truncate">{link.label}</span>
      <Icon
        name="arrowRight"
        className="h-3.5 w-3.5 shrink-0 text-gray-300 opacity-0 transition-opacity group-hover:opacity-100"
      />
    </Link>
  );
}

export function Sidebar({ user, isAdmin, unreadCount = 0 }: { user: SessionUser | null; isAdmin: boolean; unreadCount?: number }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(true);
      }
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    const q = query.trim();
    setOpen(false);
    router.push(q ? `/products?q=${encodeURIComponent(q)}` : '/products');
  }

  return (
    <>
      <aside className={`directory-sidebar ${styles.sidebar}`}>
        <div className="sidebar-body no-scrollbar">
          <div className="flex w-full flex-col gap-4">
            <div className="flex items-center gap-3">
              <Button
                ref={searchTriggerRef}
                variant="outline"
                type="button"
                onClick={() => setOpen(true)}
                aria-keyshortcuts="Control+K"
                aria-label="Search"
                className="inline-flex h-9 w-full min-w-0 flex-1 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-left text-sm text-gray-500 shadow-[inset_0_1px_2px_rgba(0,0,0,0.03)] ring-1 ring-gray-200 transition-all hover:border-gray-300 hover:bg-gray-50 hover:ring-gray-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-200 focus-visible:ring-offset-2"
              >
                <Icon name="search" className="h-4 w-4 shrink-0 text-gray-400" />
                <span className="min-w-0 flex-1 truncate">Search…</span>
                <div className="ml-auto flex shrink-0 items-center gap-0.5">
                  <kbd className="pointer-events-none inline-flex h-5 select-none items-center justify-center gap-1 rounded border border-gray-200 bg-gray-50 px-1 font-mono text-[9px] font-medium text-gray-500 shadow-sm">
                    Ctrl
                  </kbd>
                  <kbd className="pointer-events-none inline-flex h-5 select-none items-center justify-center rounded border border-gray-200 bg-gray-50 px-1.5 font-mono text-[10px] font-medium text-gray-500 shadow-sm">
                    K
                  </kbd>
                </div>
              </Button>
              <Link href="/dashboard/notifications" aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'} className="relative p-1 text-gray-500"><Icon name="bell" className="h-5 w-5"/>{unreadCount > 0 && <span className="absolute -right-2 -top-2 rounded-full bg-red-600 px-1 text-[10px] font-bold text-white" aria-hidden="true">{unreadCount > 99 ? '99+' : unreadCount}</span>}</Link>
            </div>

            <hr className="border-gray-200" />

            <nav aria-label="Primary" className="flex flex-col gap-3">
              {SIDEBAR_NAV.map((group) => (
                <div key={group.title} className="flex flex-col gap-0.5">
                  <p className="px-3 pb-1 pt-0.5 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                    {group.title}
                  </p>
                  {group.links.map((link) => (
                    <NavItem key={link.href + link.label} link={link} />
                  ))}
                </div>
              ))}

              {isAdmin ? (
                <div className="flex flex-col gap-0.5">
                  <p className="px-3 pb-1 pt-0.5 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                    Admin
                  </p>
                  <NavItem link={{ label: 'Moderation queue', href: '/admin' }} />
                </div>
              ) : null}
            </nav>

            <hr className="border-gray-200" />

            <section className={styles.directoryCard} aria-label="Startup directories">
              <div className={styles.cardTop}><span><FolderOpen size={18}/></span><Link href="/directories" className={styles.visit}>Visit <ArrowUpRight size={11}/></Link></div>
              <h2>Best startup directories</h2>
              <p>Places to list your SaaS or AI product, with free submission options.</p>
              <div className={styles.cardLinks}><Link href="/directories">Browse startup directories <ArrowUpRight size={12}/></Link><Link href="/dashboard/directory-submissions">Manage your submissions <ArrowUpRight size={12}/></Link></div>
            </section>
          </div>
        </div>
      </aside>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent onCloseAutoFocus={event=>{event.preventDefault();if(searchTriggerRef.current?.offsetParent!==null)searchTriggerRef.current?.focus();else document.querySelector<HTMLButtonElement>('[aria-label="Open navigation menu"]')?.focus();}} className="gap-0 overflow-hidden bg-white p-0 sm:max-w-lg" onOpenAutoFocus={event=>{event.preventDefault();inputRef.current?.focus();}}>
          <div className="border-b px-5 py-4 pr-12"><DialogTitle className="text-sm">Search products</DialogTitle><DialogDescription className="mt-1 text-xs">Find a product by name, tagline, or category.</DialogDescription></div>
          <form onSubmit={submitSearch} className="p-4">
            <div className="relative"><Icon name="search" className="absolute left-3 top-3 h-4 w-4 text-slate-400"/><Input ref={inputRef} aria-label="Search products" name="q" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search the product directory…" className="h-10 pl-9 text-sm" /></div>
            <div className="mt-4 flex items-center justify-between gap-3"><span className="text-[10px] text-slate-400">Press Enter to search · Esc to close</span><Button type="submit" size="sm">{query.trim()?'Search products':'Browse all products'}<Icon name="arrowRight" className="size-3.5"/></Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
