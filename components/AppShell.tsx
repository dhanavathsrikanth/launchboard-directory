import type { ReactNode } from 'react';
import { SiteHeader } from './SiteHeader';
import { Sidebar } from './Sidebar';
import { SiteFooter } from './SiteFooter';
import { BadgeMarquee } from './BadgeMarquee';
import { getCurrentUser, isAdmin } from '@/lib/auth/session';
import { sql } from '@/lib/db';
import { RightRail } from './RightRail';
import { WebsiteClickTracker } from './ProductTracker';
import { SiteLayoutSwitch } from './SiteLayoutSwitch';

export async function AppShell({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  const admin = isAdmin(user);
  const unread = user ? Number((await sql`select count(*)::int as count from notifications where user_id=${user.id} and read=false`)[0]?.count ?? 0) : 0;

  return (
    <SiteLayoutSwitch adminContent={children}>
      <WebsiteClickTracker />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-1.5 focus:text-sm focus:font-medium focus:text-gray-900 focus:shadow-md focus:ring-2 focus:ring-gray-900"
      >
        Skip to main content
      </a>

      <SiteHeader user={user} isAdmin={admin} />

      <div className="relative mx-auto flex w-full flex-col overflow-x-clip">
        <div className="directory-layout">
          <Sidebar user={user} isAdmin={admin} unreadCount={unread} />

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
    </SiteLayoutSwitch>
  );
}
