import { getCurrentUser, isAdmin } from '@/lib/auth/session';
import { getAdminSummary } from '@/lib/admin-data';
import { sql } from '@/lib/db';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminAccessCard } from '@/components/admin/AdminUI';
import './admin.css';

export const metadata = { robots: { index: false, follow: false } };
export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) return children;
  if (!isAdmin(user)) return <AdminAccessCard />;
  const [summary, unread] = await Promise.all([getAdminSummary(), sql`select count(*)::int as count from notifications where user_id=${user.id} and read=false`]);
  return <AdminShell name={user.name} email={user.email} image={user.image} pending={summary.counts.pending ?? 0} unread={Number(unread[0]?.count ?? 0)}>{children}</AdminShell>;
}
