'use client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {useState} from 'react';
import Link from 'next/link';
import {runRemoteTool} from '@/lib/actions/tools';
import type {SeoReport} from '@/lib/seo-audit';

export function SeoWorkbench(){
 const [input,setInput]=useState('');const[report,setReport]=useState<SeoReport|null>(null);const[pending,setPending]=useState(false);const[error,setError]=useState('');const[filter,setFilter]=useState('all');const[notice,setNotice]=useState('');
 async function run(event:React.FormEvent){event.preventDefault();setPending(true);setError('');setNotice('');setReport(null);try{const output=await runRemoteTool('seo-checker',input.trim());if(output.error)throw new Error(output.error);setReport(output.result as SeoReport);setFilter('all');}catch(e){setError((e as Error).message);}finally{setPending(false);}}
 const issues=report?.checks.filter(c=>!c.pass)??[];const passed=report?.checks.filter(c=>c.pass)??[];
 const checks=report?.checks.filter(c=>filter==='all'||(filter==='issues'?!c.pass:c.pass)).sort((a,b)=>Number(a.pass)-Number(b.pass))??[];
 async function copy(){if(!report)return;try{await navigator.clipboard.writeText(`SEO audit: ${report.url}\nScore: ${report.score}/100 · ${passed.length}/${report.checks.length} checks passed\n\n${report.checks.map(c=>`${c.pass?'PASS':'FIX'} — ${c.name}: ${c.detail}${c.pass?'':' '+c.fix}`).join('\n')}`);setNotice('Report copied.');}catch{setNotice('Copy is unavailable. Download the report instead.');}}
 function download(){if(!report)return;const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='seo-audit.json';a.click();URL.revokeObjectURL(url);setNotice('Report downloaded.');}
 return <div className="seo-workbench">
  <form className="seo-entry" onSubmit={run} aria-busy={pending}>
   <label htmlFor="seo-url">Which page would you like to improve?</label>
   <div className="seo-input-row"><Input id="seo-url" value={input} onChange={e=>setInput(e.target.value)} required maxLength={8000} placeholder="yourwebsite.com" autoCapitalize="none" autoCorrect="off" spellCheck={false}/><Button className="button-primary" disabled={pending}>{pending?'Auditing…':'Audit page'} <span aria-hidden="true">↗</span></Button></div>
   <p>Enter a public HTTPS page. We check the page and its robots.txt.</p>
   {pending&&<p role="status" className="seo-loading">Reading your page and checking its search essentials…</p>}
   {error&&<p className="form-error" role="alert">{error}</p>}
  </form>
  {!report&&!pending&&<div className="seo-empty"><span className="seo-eyebrow">A clearer path to a better page</span><h2>Find the gaps. Know what to fix.</h2><p>Get 11 practical checks, a search preview, and specific next steps. No signup needed.</p><div><span>✓ Search essentials</span><span>✓ Share previews</span><span>✓ Indexing signals</span></div></div>}
  {report&&<section className="seo-report" aria-label="SEO audit report">
   <div className="seo-report-heading"><div><span className="seo-eyebrow">Your page, inspected</span><h2>{new URL(report.url).hostname}</h2><a href={report.url} target="_blank" rel="noopener noreferrer">{report.url} ↗</a></div><span className="seo-http">HTTP {report.status}</span></div>
   <div className="seo-overview" role="status"><div className="seo-score" style={{'--score':report.score+'%'} as React.CSSProperties}><div><strong>{report.score}</strong><span>of 100</span></div></div><div className="seo-verdict"><span className="seo-eyebrow">On-page readiness</span><h3>{!issues.length?'The essentials are in place':report.score>=70?'A good foundation. A few gaps.':'Let’s strengthen the essentials.'}</h3><p>{issues.length?`${issues.length} ${issues.length===1?'check needs':'checks need'} attention. Start with the fixes below.`:'All checks passed. Keep reviewing as your page changes.'}</p><div className="seo-totals"><span><b>{passed.length}</b> passed</span><span><b>{issues.length}</b> to improve</span><span><b>{report.checks.length}</b> checks</span></div></div></div>
   <p className="seo-score-note">Each passed check contributes equally. This is a page checklist, not a ranking prediction.</p>
   {issues.length>0&&<div className="seo-priorities"><div className="seo-section-title"><h3>Start here</h3><span>Your next steps</span></div>{issues.map((item,i)=><div className="seo-action" key={item.id}><span className="seo-action-number">{i+1}</span><div><h4>{item.name}</h4><p>{item.fix}</p>{item.tool&&<Link href={'/tools/'+item.tool}>Open related tool ↗</Link>}</div></div>)}</div>}
   <div className="seo-section-title"><h3>Audit checklist</h3><span>{passed.length} of {report.checks.length} passed</span></div>
   <div className="seo-filters" role="group" aria-label="Filter audit checks">{[['all','All checks',report.checks.length],['issues','Needs attention',issues.length],['passed','Passed',passed.length]].map(([value,label,count])=><Button variant="ghost" key={value} aria-pressed={filter===value} onClick={()=>setFilter(String(value))}>{label} <span>{count}</span></Button>)}</div>
   <div className="seo-checks">{checks.length?checks.map(item=><details className={'seo-check '+(item.pass?'is-passed':'is-issue')} key={item.id}><summary><span className="seo-check-icon" aria-label={item.pass?'Passed':'Needs attention'}>{item.pass?'✓':'!'}</span><span><strong>{item.name}</strong><small>{item.detail}</small></span><span className="seo-expand" aria-hidden="true">+</span></summary><p>{item.pass?'This check passed for the fetched page.':item.fix}{item.id==='sitemap'?' This checks for a reference in robots.txt; it does not validate the sitemap.':''}</p></details>):<p className="seo-no-issues">No checks in this view.</p>}</div>
   <div className="seo-preview"><div className="seo-section-title"><h3>Search preview</h3><span>Illustrative</span></div><div className="seo-search-result"><span>{new URL(report.url).hostname}</span><h4>{report.title||'Your page is missing a title'}</h4><p>{report.description||'Add a meta description to explain what visitors will find.'}</p></div><p className="seo-score-note">Search engines may rewrite titles and descriptions.</p></div>
   <details className="seo-page-details"><summary>Extracted page details</summary><dl><dt>Title</dt><dd>{report.title||'Not found'}</dd><dt>Meta description</dt><dd>{report.description||'Not found'}</dd><dt>H1 headings</dt><dd>{report.h1.join(' · ')||'Not found'}</dd><dt>Canonical URL</dt><dd>{report.canonical||'Not found'}</dd></dl></details>
   <div className="seo-report-footer"><span>Checked {new Date(report.checkedAt).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})} · Single page audit</span><div><Button variant="outline" className="button-secondary" onClick={copy}>Copy report</Button><Button variant="outline" className="button-secondary" onClick={download}>Download JSON ↓</Button></div></div><p className="seo-notice" role="status">{notice}</p>
   <details className="seo-page-details"><summary>View raw data</summary><pre className="code-block">{JSON.stringify(report,null,2)}</pre></details>
   <p className="seo-score-note">Domain Rating is not included. This checks the fetched HTML, not JavaScript-rendered content or site-wide SEO.</p>
  </section>}
 </div>;
}
