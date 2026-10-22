'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Logo } from './Logo';
import { Icon } from './Icons';
import { SIDEBAR_NAV } from '@/lib/site';
import type { SessionUser } from '@/lib/auth/session';

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function SiteHeader({ user, isAdmin }: { user: SessionUser | null; isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const avatar = user ? (
    <Link
      aria-label="Dashboard"
      href="/dashboard"
      className="rounded-xl shadow-sm ring-1 ring-gray-200 transition-all hover:shadow-md hover:ring-gray-300"
    >
      <span className="relative flex h-9 w-9 shrink-0 overflow-hidden rounded-xl">
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.image} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full w-full items-center justify-center rounded-xl bg-gray-900 text-[11px] font-semibold text-white">
            {initials(user.name) || 'U'}
          </span>
        )}
      </span>
    </Link>
  ) : (
    <Link
      href="/auth/sign-in"
      className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-900 shadow-sm transition-all hover:bg-gray-50 hover:ring-1 hover:ring-gray-300"
    >
      Sign in
    </Link>
  );

  return (
    <header className="directory-header">
      <div className="w-full md:my-auto">
        <div className="relative flex items-center justify-between gap-3">
          <Link aria-label="Home" href="/" className="shrink-0">
            <span className="sr-only">Home</span>
            <Logo />
          </Link>

          <div className="hidden items-center gap-3 min-[1180px]:flex">
            {isAdmin ? (
              <Link
                href="/admin"
                className="rounded-lg px-2 py-1 text-xs font-medium text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
              >
                Admin
              </Link>
            ) : null}
            <Link
              href="/dashboard/products/new"
              className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-gray-50 shadow-[0_1px_2px_rgba(0,0,0,0.1)] transition-all hover:bg-gray-800 hover:ring-4 hover:ring-gray-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-gray-950"
            >
              <Icon name="plus" className="h-4 w-4" />
              New Launch
            </Link>
            {avatar}
          </div>

          <div className="flex items-center gap-2 min-[1180px]:hidden">
            {user ? null : (
              <Link
                href="/auth/sign-in"
                className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-900"
              >
                Sign in
              </Link>
            )}
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-label="Open Navigation Menu"
              className="relative inline-flex items-center justify-center rounded-xl border border-gray-300 bg-white p-1.5 text-sm font-medium text-gray-900 shadow-[inset_0_1px_2px_rgba(0,0,0,0.03)] ring-1 ring-gray-200 transition-all hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-black duration-100 ease-in-out outline-offset-2 outline-0"
            >
              <Icon name="menu" className="h-6 w-6 shrink-0" />
            </button>
          </div>
        </div>

        <div
          className={`mt-4 max-h-[min(75dvh,calc(100dvh-12rem))] flex-col overflow-hidden border-t border-gray-200/80 pt-4 ease-in-out will-change-transform min-[1180px]:hidden ${
            open ? 'flex' : 'hidden'
          }`}
        >
          <div className="flex shrink-0 items-center justify-between gap-4 pb-4">
            <Link
              href="/dashboard/products/new"
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-gray-50 shadow-[0_1px_2px_rgba(0,0,0,0.1)] transition-all hover:bg-gray-800 hover:ring-4 hover:ring-gray-200"
            >
              <Icon name="plus" className="h-4 w-4" />
              New Launch
            </Link>
            {user ? (
              <Link
                href="/dashboard"
                aria-label="Dashboard"
                className="rounded-xl shadow-sm ring-1 ring-gray-200"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-900 text-[11px] font-semibold text-white">
                  {initials(user.name) || 'U'}
                </span>
              </Link>
            ) : null}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-gray-200 px-0.5 pt-4 pb-1 [-webkit-overflow-scrolling:touch]">
            {SIDEBAR_NAV.map((group) => (
              <div key={group.title} className="mb-4 flex flex-col gap-0.5">
                <p className="px-3 pb-1 pt-0.5 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                  {group.title}
                </p>
                {group.links.map((link) => (
                  <Link
                    key={link.href + link.label}
                    href={link.href}
                    aria-current={pathname===link.href||(link.href==='/dashboard/products'&&pathname.startsWith('/dashboard/products/'))?'page':undefined}
                    className="group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-gray-700 transition-all hover:bg-white hover:text-gray-900 hover:shadow-[0_1px_3px_rgba(0,0,0,0.05)] hover:ring-1 hover:ring-black/5"
                  >
                    <span className="min-w-0 flex-1 truncate">{link.label}</span>
                    <Icon
                      name="arrowRight"
                      className="h-3.5 w-3.5 shrink-0 text-gray-300 opacity-0 transition-opacity group-hover:opacity-100"
                    />
                  </Link>
                ))}
              </div>
            ))}
            {isAdmin ? (
              <div className="mb-4 flex flex-col gap-0.5">
                <p className="px-3 pb-1 pt-0.5 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                  Admin
                </p>
                <Link
                  href="/admin"
                  className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-gray-700 hover:bg-white hover:text-gray-900"
                >
                  Moderation queue
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
