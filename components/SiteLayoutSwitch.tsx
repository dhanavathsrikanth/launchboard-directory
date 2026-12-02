'use client';
import { usePathname } from 'next/navigation';

/** Admin owns its full-width workspace while public pages keep the directory shell. */
export function SiteLayoutSwitch({ children, adminContent }: { children: React.ReactNode; adminContent: React.ReactNode }) {
  const pathname = usePathname();
  return <>{pathname === '/admin' || pathname.startsWith('/admin/') ? adminContent : children}</>;
}
