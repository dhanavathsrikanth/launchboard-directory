import {notFound} from 'next/navigation';
import { CatalogPage } from '@/components/CatalogPage';
import { ResourcePage,resourceTitles } from '@/components/ResourcePage';
import { ToolsPage } from '@/components/ToolsPage';
import {routeMetadata} from '@/lib/route-seo';
export const dynamic='force-dynamic';
export async function generateMetadata({params,searchParams}:{params:Promise<{path:string[]}>;searchParams:Promise<Record<string,string>>}){const {path}=await params;return routeMetadata(path,await searchParams);}
export default async function Page({params,searchParams}:{params:Promise<{path:string[]}>;searchParams:Promise<Record<string,string>>}){const {path}=await params;if(path.length>2||(resourceTitles[path[0]]&&path[0]!=='blog'&&path.length>1))notFound();if(path[0]==='tools')return <ToolsPage slug={path[1]}/>;if(resourceTitles[path[0]])return <ResourcePage path={path}/>;return <CatalogPage path={path} query={await searchParams}/>;}
