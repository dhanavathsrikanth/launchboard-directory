import { WorkspacePage } from '@/components/WorkspacePage';
export const dynamic='force-dynamic';
export const metadata={title:'Dashboard',robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string>>}){const q=await searchParams;return <WorkspacePage notice={q.submitted?'Your launch was submitted for review.':q.updated?'Product updated.':q.deleted?'Product deleted.':undefined}/>;}
