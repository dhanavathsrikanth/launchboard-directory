import type { ReactNode } from 'react';
import { SiteHeader } from './SiteHeader';
import { Sidebar } from './Sidebar';
import { SiteFooter } from './SiteFooter';
import { BadgeMarquee } from './BadgeMarquee';
import { getCurrentUser, isAdmin } from '@/lib/auth/session';
import { RightRail } from './RightRail';
import { WebsiteClickTracker } from './ProductTracker';

export async function AppShell({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  const admin = isAdmin(user);

  return (
    <>
      <WebsiteClickTracker />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-1.5 focus:text-sm focus:font-medium focus:text-gray-900 focus:shadow-md focus:ring-2 focus:ring-gray-900"
      >
        Skip to main content
      </a>

      <SiteHeader user={user} isAdmin={admin} />

      <div className="relative mx-auto flex flex-col overflow-x-clip">
        <div className="directory-layout">
          <Sidebar user={user} isAdmin={admin} />

          <div className="directory-center">
            <main id="main" className="directory-main">
              {children}
            </main>
          </div>
          <RightRail />
        </div>

        <BadgeMarquee />
        <SiteFooter />
      </div>
    </>
  );
}
