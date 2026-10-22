import { WorkspacePage } from '@/components/WorkspacePage';
export const dynamic='force-dynamic';
const titles:Record<string,string>={products:'My products',analytics:'Analytics',streaks:'Daily streaks',profile:'Maker profile',settings:'Settings',notifications:'Notifications','directory-submissions':'Directory submissions'};
export async function generateMetadata({params}:{params:Promise<{section:string}>}){const {section}=await params;return {title:titles[section]||'Your workspace',robots:{index:false,follow:false}};}
export default async function Page({params,searchParams}:{params:Promise<{section:string}>;searchParams:Promise<Record<string,string>>}){const query=await searchParams;return <WorkspacePage section={(await params).section} status={query.status} query={query}/>;}
