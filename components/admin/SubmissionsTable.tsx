import type { AdminProduct } from '@/lib/admin-data';
import { ProductTable } from '@/components/shadcn-studio/table/table-16';
import { AdminEmpty } from './AdminUI';

export function SubmissionsTable({ rows, filtered = false }: { rows: AdminProduct[]; filtered?: boolean }) {
  if (!rows.length) return <AdminEmpty title={filtered ? 'No submissions match your filters' : 'Your review queue is clear'} description={filtered ? 'Try a different product name, maker, or status.' : 'New product submissions will appear here. You can browse published products from the status tabs.'} />;
  return <ProductTable key={rows.map(row => row.id).join(':')} items={rows} />;
}
