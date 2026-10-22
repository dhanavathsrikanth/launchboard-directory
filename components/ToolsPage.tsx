import Link from 'next/link';
import {notFound} from 'next/navigation';
import {toolCatalog} from '@/lib/tool-catalog';
import {PageHeading,Section,AskAI} from './DirectoryUI';
import {ToolWorkbench} from './ToolWorkbench';
import {toolDescriptions} from '@/lib/tool-descriptions';
import {ToolGuide} from './ToolGuide';
export function ToolsPage({slug}:{slug?:string}){
 if(slug){const tool=toolCatalog.find(t=>t.slug===slug);if(!tool)notFound();return <div className="full-width-page"><div className="px-7 text-[11px] text-gray-400 mb-5"><Link href="/tools">Free tools</Link> / {tool.category}</div><PageHeading title={tool.title} description={toolDescriptions[slug]??(tool.remote?'Inspect a public website, review the findings, and export the result.':tool.category==='Converters'?'Convert your content into clean Markdown. Your input stays on this device.':'Prepare your input, review a readable result, and copy or download it for your project.')}/><AskAI title={tool.title} path={'/tools/'+slug}/><ToolWorkbench key={slug} slug={slug} remote={tool.remote}/><ToolGuide slug={slug}/><Section title="Keep building"><div className="px-7 flex flex-wrap gap-3"><Link className="button-secondary" href="/tools">All free tools</Link><Link className="button-secondary" href="/dashboard/products/new">Launch your product ↗</Link></div></Section></div>;}
 return <div className="full-width-page"><PageHeading title="Free tools for your next launch" description={`${toolCatalog.length} focused utilities for copy, search metadata, sitemaps, website checks, and launch preparation.`}/><div className="px-7 py-5 flex flex-wrap gap-2">{[...new Set(toolCatalog.map(t=>t.category))].map(c=><a key={c} className="pill" href={'#'+c.replaceAll(' ','-')}>{c}</a>)}</div>{[...new Set(toolCatalog.map(t=>t.category))].map(c=><Section title={c} id={c.replaceAll(' ','-')} key={c}><div className="hub-grid">{toolCatalog.filter(t=>t.category===c).map(t=><Link className="hub-card" key={t.slug} href={'/tools/'+t.slug}><h2>{t.title}</h2><p>{t.remote?'Check a public website':'Generate, preview, and export'}</p><span>Open tool ↗</span></Link>)}</div></Section>)}</div>;
}
