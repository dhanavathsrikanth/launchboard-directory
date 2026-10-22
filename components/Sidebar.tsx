'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { Icon, type IconName } from './Icons';
import { SIDEBAR_NAV, type NavLink } from '@/lib/site';
import type { SessionUser } from '@/lib/auth/session';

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

  return (
    <Link
      href={link.href}
      aria-current={pathname===link.href||(link.href==='/dashboard/products'&&pathname.startsWith('/dashboard/products/'))?'page':undefined}
      className="group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-gray-700 transition-all hover:bg-white hover:text-gray-900 hover:shadow-[0_1px_3px_rgba(0,0,0,0.05)] hover:ring-1 hover:ring-black/5"
    >
      <Icon
        name={icon}
        className="h-[18px] w-[18px] shrink-0 text-gray-400 transition-colors group-hover:text-gray-900"
      />
      <span className="min-w-0 flex-1 truncate">{link.label}</span>
      <Icon
        name="arrowRight"
        className="h-3.5 w-3.5 shrink-0 text-gray-300 opacity-0 transition-opacity group-hover:opacity-100"
      />
    </Link>
  );
}

export function Sidebar({ user, isAdmin }: { user: SessionUser | null; isAdmin: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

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
      <aside className="directory-sidebar">
        <div className="sidebar-body no-scrollbar">
          <div className="flex w-full flex-col gap-4">
            <div className="flex items-center gap-3">
              <button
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
              </button>
              <Link href="/dashboard/notifications" aria-label="Notifications" className="p-1 text-gray-500"><Icon name="bell" className="h-5 w-5"/></Link>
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

            <div className="rounded-xl border border-gray-200 bg-white p-3">
              <p className="mb-0.5 text-sm font-semibold tracking-tight text-gray-900">
                {user ? `Hi, ${user.name.split(' ')[0]}` : 'Launch your product'}
              </p>
              <p className="mb-3 min-h-[2lh] text-xs leading-relaxed text-gray-500">
                {user
                  ? 'Track upvotes and reviews, or submit another launch.'
                  : 'Submit a launch, collect upvotes, and get an indexable product page.'}
              </p>
              <Link
                href={user ? '/dashboard/products/new' : '/auth/sign-up'}
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-gray-900 px-3 text-xs font-medium text-gray-50 transition-all hover:bg-gray-800 hover:ring-4 hover:ring-gray-200"
              >
                {user ? 'New launch' : 'Get started'}
                <Icon name="arrowRight" className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </aside>

      {open ? (
        <div
          className="fixed inset-0 z-[60] flex items-start justify-center bg-gray-900/30 px-4 pt-[12vh] backdrop-blur-sm"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Search products"
        >
          <form
            onSubmit={submitSearch}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-gray-200 px-4">
              <Icon name="search" className="h-4 w-4 shrink-0 text-gray-400" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search products, categories…"
                className="h-12 w-full bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close search"
                className="rounded-md p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-900"
              >
                <Icon name="close" className="h-4 w-4" />
              </button>
            </div>
            <button
              type="submit"
              className="flex w-full items-center justify-between px-4 py-3 text-left text-sm text-gray-600 transition-colors hover:bg-gray-50"
            >
              <span>
                {query.trim() ? `Search for “${query.trim()}”` : 'Browse all products'}
              </span>
              <kbd className="rounded border border-gray-200 bg-gray-50 px-1.5 py-0.5 font-mono text-[10px] text-gray-500">
                Enter
              </kbd>
            </button>
          </form>
        </div>
      ) : null}
    </>
  );
}
