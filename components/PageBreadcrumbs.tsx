"use client";
import Link from 'next/link';
import { Fragment } from 'react';
import { usePathname } from 'next/navigation';
import { Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, BreadcrumbPage, BreadcrumbSeparator } from './ui/breadcrumb';
const names:Record<string,string>={dashboard:'Workspace',tools:'Free tools',blog:'Guides',directories:'Directories',products:'Products',categories:'Categories',makers:'Makers',country:'Countries',platform:'Platforms',tech:'Technology',tags:'Tags',alternatives:'Alternatives',week:'Launch weeks'};
export function PageBreadcrumbs({title}:{title:string}) {
 const pathname=usePathname();
 const parts=pathname.split('/').filter(Boolean);
 if(!parts.length)return null;
 return <Breadcrumb className="ui-breadcrumb"><BreadcrumbList><BreadcrumbItem><BreadcrumbLink asChild><Link href="/">Home</Link></BreadcrumbLink></BreadcrumbItem>{parts.length>1&&parts.slice(0,-1).map((part,i)=><Fragment key={i}><BreadcrumbSeparator/><BreadcrumbItem><BreadcrumbLink asChild><Link href={'/'+parts.slice(0,i+1).join('/')}>{names[part]??part.replaceAll('-',' ')}</Link></BreadcrumbLink></BreadcrumbItem></Fragment>)}<BreadcrumbSeparator/><BreadcrumbItem><BreadcrumbPage>{title}</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>;
}
