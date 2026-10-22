import {pageMetadata} from '@/lib/seo';
import { ResourcePage } from '@/components/ResourcePage';
export const dynamic='force-dynamic';
export const metadata=pageMetadata('Product listings and promotion plans','Free reviewed product listings and optional promotion requests. Every approved ordinary product listing includes a direct official website link.','/pricing');
export default function Page(){return <ResourcePage path={['pricing']}/>;}
