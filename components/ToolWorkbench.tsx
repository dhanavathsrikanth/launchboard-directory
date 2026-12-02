'use client';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import {useEffect,useRef,useState} from 'react';
import {runRemoteTool} from '@/lib/actions/tools';
import {localTool} from '@/lib/local-tools';
import {SeoWorkbench} from './SeoWorkbench';
import {AssetWorkbench} from './AssetWorkbench';
import {ToolResult} from './ToolResult';
import examples from '@/lib/tool-examples.json';
import {inputLabels,extraFields,fieldHelp,toolLimits} from '@/lib/tool-options';

const labels:Record<string,[string,string]>={
 'utm-builder':['Website URL','Campaign source'],'keyword-generator':['Seed keyword','Audience'],'word-counter':['Your text',''],'reading-time':['Your text',''],'keyword-density':['Your text',''],'readability-checker':['Your text',''],'slug-generator':['Page title',''],'iso-week':['Date (YYYY-MM-DD)',''],'meta-description':['Meta description','Page title'],'serp-preview':['Meta description','Page title'],'open-graph':['Description','Page title'],'title-tag-generator':['Keyword / product','Brand'],'robots-txt-generator':['Website origin (https://example.com)','Disallowed paths (comma-separated)'],'llms-txt-generator':['Page URLs (one per line)','Site name'],'faq-schema-generator':['Question on one line, answer below; blank line between pairs',''],'startup-name-generator':['Core keyword',''],'tagline-generator':['Product idea','Audience'],'show-hn-title-scorer':['Your Show HN title',''],'email-signature-generator':['Your name','Role'],'press-kit-generator':['Product description','Product name'],'backlink-value-calculator':['Domain Rating (0–100)','Estimated monthly visits'],'redirect-generator':['Source path','Destination URL'],'sitemap-compare':['First sitemap XML or URL list','Second sitemap XML or URL list'],'website-compare':['First website','Second website'],'email-auth-checker':['Domain','DKIM selector (optional)'],'qr-code-generator':['URL or text',''],'favicon-generator':['Initials (1–3 characters)','Background colour (hex)'],'og-image-generator':['Image headline','Brand name'],'startup-validation':['Describe your idea and the problem','Audience']};
Object.assign(labels,inputLabels);
const checklist=['Define one specific audience','Write a clear product tagline','Check the landing page on a phone','Test sign-up and the first useful action','Prepare a square product logo','Capture useful product screenshots','Confirm pricing and support details','Write the maker profile','Save and review your launch listing','Share with a relevant audience','Answer community questions','Review visits, clicks, and feedback'];
export function ToolWorkbench({slug,remote}:{slug:string;remote:boolean}){
 const [ready,setReady]=useState(false);
 useEffect(()=>{setReady(true);},[]);
 const [input,setInput]=useState('');const[second,setSecond]=useState('');const[extra,setExtra]=useState<Record<string,string>>({});const[result,setResult]=useState('');const[error,setError]=useState('');const[pending,setPending]=useState(false);const[copied,setCopied]=useState(false);const[image,setImage]=useState('');const[checks,setChecks]=useState<string[]>([]);const canvasRef=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{try{setChecks(JSON.parse(localStorage.getItem('launchboard-checklist')??'[]'));}catch{}},[]);

 const [label,secondLabel]=labels[slug]??[remote?(slug==='bulk-domain-rating'?'Domains (one per line)':'Public website URL'):slug.startsWith('sitemap')?'Sitemap XML or URL list':slug.includes('markdown')?'Paste your '+(slug.split('-')[0].toUpperCase()):'Your content',''];
 async function run(){setPending(true);setError('');setCopied(false);setImage('');try{
  if(!input.trim())throw new Error('Add an input first.');
  if(slug==='qr-code-generator'){const QR=await import('qrcode');setImage(await QR.toDataURL(input,{width:512,margin:2,errorCorrectionLevel:'M'}));setResult('QR code generated. Download the PNG below.');return;}
  if(slug==='favicon-generator'||slug==='og-image-generator'){
   const canvas=canvasRef.current!;const og=slug==='og-image-generator';canvas.width=og?1200:512;canvas.height=og?630:512;const ctx=canvas.getContext('2d')!;ctx.fillStyle=og?'#f5f7fa':/^#[0-9a-f]{6}$/i.test(second)?second:'#152033';ctx.fillRect(0,0,canvas.width,canvas.height);
   if(og){ctx.fillStyle='#141b29';ctx.fillRect(60,70,52,7);ctx.fillStyle='#182131';ctx.font='bold 60px system-ui';let text='',y=220;for(const word of input.split(/\s+/)){const next=text+word+' ';if(ctx.measureText(next).width>1080){ctx.fillText(text,60,y);y+=80;text=word+' ';}else text=next;}ctx.fillText(text,60,y);ctx.fillStyle='#7b8798';ctx.font='24px system-ui';ctx.fillText(second||'Your brand',60,550);}else{ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 210px system-ui';ctx.fillText(input.slice(0,3).toUpperCase(),256,270);}
   setImage(canvas.toDataURL('image/png'));setResult(og?'1200 × 630 Open Graph image':'512 × 512 favicon PNG');return;
  }
  let value:unknown;if(remote){const output=await runRemoteTool(slug,input.trim(),second.trim(),extra);if(output.error)throw new Error(output.error);value=slug==='webpage-to-markdown'?localTool('html-to-markdown',(output.result as {html:string}).html,''):output.result;}else{let content=input,comparison=second;let fetched:unknown;const url=/^https?:\/\/\S+$/i;if(slug.startsWith('sitemap-')&&!['sitemap-generator','sitemap-index-generator'].includes(slug)){if(url.test(input.trim())){const output=await runRemoteTool('sitemap-data',input.trim());if(output.error)throw new Error(output.error);const data=output.result as {content:string};content=data.content;fetched=output.result;}if(slug==='sitemap-compare'&&url.test(second.trim())){const output=await runRemoteTool('sitemap-data',second.trim());if(output.error)throw new Error(output.error);comparison=(output.result as {content:string}).content;}}value=localTool(slug,content,comparison,extra);if(fetched)value={result:value,fetch:fetched};}
  setResult(typeof value==='string'?value:JSON.stringify(value,null,2));
 }catch(e){setError((e as Error).message);}finally{setPending(false);}}
 function download(){const blob=new Blob([result],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=slug+'.txt';a.click();URL.revokeObjectURL(url);}
 if(slug==='launch-checklist')return <div className="directory-form"><p className="muted">{checks.length} of {checklist.length} complete. Saved on this device.</p><div className="progress-bar"><div style={{width:checks.length/checklist.length*100+'%'}}/></div>{checklist.map(item=><label className="check-label border-b border-gray-200 py-3" key={item}><input type="checkbox" checked={checks.includes(item)} onChange={e=>{const next=e.target.checked?[...checks,item]:checks.filter(v=>v!==item);setChecks(next);localStorage.setItem('launchboard-checklist',JSON.stringify(next));}}/>{item}</label>)}<Button variant="outline" className="button-secondary self-start" onClick={()=>{setChecks([]);localStorage.removeItem('launchboard-checklist');}}>Reset checklist</Button></div>;
 const long=['faq-schema-generator','robots-txt-generator','llms-txt-generator','press-kit-generator','startup-validation'].includes(slug)||slug.includes('markdown')||slug.includes('sitemap')||['word-counter','reading-time','readability-checker','keyword-density','faq-schema-generator','bulk-domain-rating'].includes(slug);
 const more=extraFields[slug]??[];
 if(slug==='seo-checker')return <SeoWorkbench/>;
 if(['favicon-generator','og-image-generator','qr-code-generator'].includes(slug))return <AssetWorkbench slug={slug}/>;
 return <form className="directory-form tool-workbench" data-ready={ready} onSubmit={e=>{e.preventDefault();run();}}>
 <div className="tool-workbench-intro"><div><span className="seo-eyebrow">{remote?'Public website inspection':'Private by design · runs on your device'}</span><h2>{remote?'Inspect. Understand. Improve.':'A useful result, without the busywork.'}</h2></div><div className="tool-example-actions"><Button variant="outline" type="button" className="button-secondary" disabled={!ready} onClick={()=>{const values=(examples as Record<string,string[]>)[slug]??[];setInput(values[0]??'');setSecond(values[1]??'');setResult('');setError('');}}>Try example</Button><Button variant="ghost" type="button" className="tool-clear" onClick={()=>{setInput('');setSecond('');setExtra({});setResult('');setError('');}}>Clear</Button></div></div>
 {toolLimits[slug]&&<p className="tool-limit">{toolLimits[slug]}</p>}
 <label>{label}{long?<Textarea rows={7} value={input} onChange={e=>setInput(e.target.value)} maxLength={200000} spellCheck={false}/>:<Input value={input} onChange={e=>setInput(e.target.value)} placeholder={remote?'https://example.com':undefined} maxLength={8000}/>}</label>
 {secondLabel&&<label>{secondLabel}{['sitemap-compare','sitemap-split-merge','robots-txt-generator'].includes(slug)?<Textarea rows={5} value={second} onChange={e=>setSecond(e.target.value)}/>:<Input value={second} onChange={e=>setSecond(e.target.value)} maxLength={2000}/>}</label>}
 {more.map(k=><label key={k}>{k.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase())}{k==='tools'?<Textarea value={extra[k]??''} onChange={e=>setExtra({...extra,[k]:e.target.value})} rows={4}/>:<Input value={extra[k]??''} onChange={e=>setExtra({...extra,[k]:e.target.value})}/>}<small className="tool-field-help">{fieldHelp[k]}</small></label>)}
 {remote&&<p className="muted">Checks public HTTPS destinations. Websites can block automated access. Results describe the HTML or file returned by the server.</p>}
 <Button className="button-primary self-start" disabled={!ready||pending||['domain-rating','bulk-domain-rating'].includes(slug)}>{pending?'Working…':remote?'Run check':'Generate result'} ↗</Button>
 {error&&<p className="form-error" role="alert">{error}</p>}
 {result&&['serp-preview','meta-description','open-graph'].includes(slug)&&<section className="seo-preview" aria-label="Link preview"><h2 className="mb-3 text-sm font-semibold">{slug==='open-graph'?'Social link preview':'Search preview'}</h2><div className="seo-search-result"><span>{extra.url||'https://example.com'}</span><h4>{second||'Your page title'}</h4><p>{input}</p></div><p className="muted">Illustrative preview. Search engines and social platforms may display a different snippet.</p></section>}
 {result&&<ToolResult result={result} slug={slug}/>}
 <canvas ref={canvasRef} className="hidden"/>
 </form>;
}
