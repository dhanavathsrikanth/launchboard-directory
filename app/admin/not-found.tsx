import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { AdminEmpty } from '@/components/admin/AdminUI';
export default function NotFound(){return <AdminEmpty title="Submission not found" description="This product may have been removed, or the link may be incorrect." action={<Button asChild><Link href="/admin/products">Back to submissions</Link></Button>}/>;}
