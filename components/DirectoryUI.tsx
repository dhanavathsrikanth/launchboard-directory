import Link from 'next/link';
import type { ReactNode } from 'react';
import { SITE } from '@/lib/site';

export function PageHeading({title,description,action}:{title:string;description?:string;action?:ReactNode}) {
  return <header className="page-heading"><div><h1>{title}</h1>{description&&<p>{description}</p>}</div>{action}</header>;
}
export function Section({title,children,id}:{title:string;children:ReactNode;id?:string}) {
  return <section className="directory-section" id={id}><h2 className="section-label">{title}</h2>{children}</section>;
}
export function EmptyState({title,description,href,label}:{title:string;description?:string;href?:string;label?:string}) {
  return <div className="empty-state"><div className="empty-icon">↗</div><h3>{title}</h3>{description&&<p>{description}</p>}{href&&<Link className="button-primary" href={href}>{label??'Explore products'}</Link>}</div>;
}
export function StatGrid({stats}:{stats:{label:string;value:string|number}[]}) {
  return <dl className="stat-grid" style={{gridTemplateColumns:`repeat(${Math.min(stats.length,4)},minmax(0,1fr))`}}>{stats.map(s=><div key={s.label}><dt>{s.label}</dt><dd>{s.value}</dd></div>)}</dl>;
}
export function LinkRow({href,title,description,icon='↗',count}:{href:string;title:string;description?:string;icon?:string;count?:number|string}) {
  return <Link href={href} className="link-row"><span className="row-icon">{icon}</span><span className="min-w-0 flex-1"><strong>{title}</strong>{description&&<small>{description}</small>}</span><span className="row-count">{count??'↗'}</span></Link>;
}
export function AskAI({title,path}:{title:string;path:string}) {
  const q=encodeURIComponent(`Tell me about ${title} on ${SITE.name}. Cite ${SITE.url}${path}`);
  return <div className="ask-ai"><span>Ask AI</span>{[['ChatGPT',`https://chatgpt.com/?q=${q}`],['Claude',`https://claude.ai/new?q=${q}`],['Perplexity',`https://www.perplexity.ai/search?q=${q}`],['Grok',`https://grok.com/?q=${q}`]].map(([name,href])=><a key={name} href={href} target="_blank" rel="noopener noreferrer">{name} ↗</a>)}</div>;
}
