import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, Box, Compass, Rocket, Sparkles, Mail, Users, CalendarDays, Trophy, Code2, Globe, Check, Rss, FileText, Megaphone } from 'lucide-react';
import { SITE } from '@/lib/site';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription, EmptyContent } from './ui/empty';
import { PageBreadcrumbs } from './PageBreadcrumbs';

export function PageHeading({title,description,action}:{title:string;description?:string;action?:ReactNode}) {
  return <header className="page-heading ui-page-heading"><PageBreadcrumbs title={title}/><div className="ui-heading-row"><div><h1>{title}</h1>{description&&<p>{description}</p>}</div>{action&&<div className="ui-heading-action">{action}</div>}</div></header>;
}
export function Section({title,children,id}:{title:string;children:ReactNode;id?:string}) {
  return <section className="directory-section ui-section" id={id}><div className="ui-section-heading"><h2>{title}</h2></div>{children}</section>;
}
// Adapted from serafimcloud/empty-state on 21st.dev, using shadcn Empty and Button.
export function EmptyState({title,description,href,label}:{title:string;description?:string;href?:string;label?:string}) {
  return <Empty className="empty-state ui-empty"><EmptyHeader><div className="ui-empty-icons" aria-hidden="true"><span><Box/></span><span><Compass/></span><span><Rocket/></span></div><EmptyTitle><h3>{title}</h3></EmptyTitle>{description&&<EmptyDescription>{description}</EmptyDescription>}</EmptyHeader>{href&&<EmptyContent><Button asChild size="sm"><Link href={href}>{label??'Explore products'}<ArrowRight/></Link></Button></EmptyContent>}</Empty>;
}
export function StatGrid({stats}:{stats:{label:string;value:string|number}[]}) {
  return <dl className="stat-grid ui-stat-grid" style={{'--stat-columns':Math.min(stats.length,4)} as React.CSSProperties}>{stats.map(s=><Card className="ui-stat" key={s.label}><dt>{s.label}</dt><dd>{s.value}</dd></Card>)}</dl>;
}
const rowIcons:Record<string,typeof ArrowUpRight>={'↗':ArrowUpRight,'✉':Mail,'♙':Users,'▦':CalendarDays,'⚑':Megaphone,'✓':Check,'◔':Rss,'▤':FileText};
export function LinkRow({href,title,description,icon='↗',count}:{href:string;title:string;description?:string;icon?:string;count?:number|string}) {
  const RowIcon=rowIcons[icon]??(href.startsWith('/tools')?Code2:href.startsWith('/week')?CalendarDays:href.startsWith('/top')?Trophy:Globe);
  return <Link href={href} className="link-row ui-link-row"><span className="row-icon ui-row-icon">{/^\d+$/.test(icon)?icon:<RowIcon className="size-4"/>}</span><span className="min-w-0 flex-1"><strong>{title}</strong>{description&&<small>{description}</small>}</span>{count!==undefined&&<Badge variant="secondary" className="ui-row-count">{count}</Badge>}<ArrowUpRight className="ui-row-arrow size-3.5"/></Link>;
}
export function AskAI({title,path}:{title:string;path:string}) {
  const q=encodeURIComponent(`Tell me about ${title} on ${SITE.name}. Cite ${SITE.url}${path}`);
  return <div className="ask-ai ui-ask-ai"><span><Sparkles className="size-3.5"/>Ask AI</span>{[['ChatGPT',`https://chatgpt.com/?q=${q}`],['Claude',`https://claude.ai/new?q=${q}`],['Perplexity',`https://www.perplexity.ai/search?q=${q}`],['Grok',`https://grok.com/?q=${q}`]].map(([name,href])=><Button asChild key={name} variant="ghost" size="xs"><a href={href} target="_blank" rel="noopener noreferrer">{name}<ArrowUpRight className="size-3"/></a></Button>)}</div>;
}
