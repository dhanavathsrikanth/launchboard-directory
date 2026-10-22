'use server';
import { safeFetch,publicHost } from '@/lib/safe-fetch';
import { headers } from 'next/headers';
import { resolveTxt,resolveMx,resolveNs,resolve4,resolve6,resolveCname,resolveSoa } from 'node:dns/promises';
import { createHash } from 'node:crypto';
import {checkLlms,checkRobots} from '@/lib/content-checks';
import { decodeHtml } from '@/lib/seo-audit';
import { buildSeoReport } from '@/lib/seo-audit';
import {sitemapContent} from '@/lib/sitemap-fetch';

const buckets=new Map<string,{count:number;at:number}>();
function attr(tag:string,key:string){return new RegExp(`\\b${key}\\s*=\\s*["']([^"']*)["']`,'i').exec(tag)?.[1]??'';}
function plain(html:string){return decodeHtml(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim());}
function inspect(body:string,url:string){
 const meta=[...body.matchAll(/<meta\b[^>]*>/gi)].map(m=>({name:attr(m[0],'name')||attr(m[0],'property'),content:attr(m[0],'content')})).filter(m=>m.name);
 const get=(n:string)=>meta.find(m=>m.name.toLowerCase()===n)?.content??'';
 const title=plain(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(body)?.[1]??'');
 const headings=[...body.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map(m=>({level:Number(m[1]),text:plain(m[2])}));
 const links=[...body.matchAll(/<a\b[^>]*>/gi)].map(m=>({href:attr(m[0],'href'),rel:attr(m[0],'rel')}));
 const canonical=[...body.matchAll(/<link\b[^>]*>/gi)].find(m=>attr(m[0],'rel')==='canonical');
 const checks=[{check:'Title is present',pass:!!title},{check:'Title is 15–65 characters',pass:title.length>=15&&title.length<=65},{check:'Meta description is present',pass:!!get('description')},{check:'Meta description is 50–170 characters',pass:get('description').length>=50&&get('description').length<=170},{check:'One H1 heading',pass:headings.filter(h=>h.level===1).length===1},{check:'Canonical URL',pass:!!canonical},{check:'Open Graph title',pass:!!get('og:title')},{check:'Open Graph image',pass:!!get('og:image')},{check:'Viewport meta tag',pass:!!get('viewport')},{check:'Page does not declare noindex',pass:!get('robots').includes('noindex')}];
 return {url,title,description:get('description'),canonical:canonical?attr(canonical[0],'href'):'',score:checks.filter(c=>c.pass).length*10,checks,headings,meta,links};
}
export async function runRemoteTool(slug:string,input:string,second='',extras:Record<string,string>={}):Promise<{result?:unknown;error?:string}>{
 try{
  if(input.length>8000||second.length>1000||JSON.stringify(extras).length>8000)throw new Error('The input is too long.');
  const h=await headers();const identity=createHash('sha256').update(h.get('x-forwarded-for')??'local').digest('hex');const now=Date.now();let bucket=buckets.get(identity);if(!bucket||now-bucket.at>60000){bucket={count:0,at:now};buckets.set(identity,bucket);}if(++bucket.count>15)throw new Error('You’ve made several checks. Try again in a minute.');if(buckets.size>1000)buckets.clear();
  if(['domain-rating','bulk-domain-rating'].includes(slug))return {error:'Live Ahrefs Domain Rating requires an Ahrefs integration. No score has been estimated. Use the dated directory reference scores, or check this domain in Ahrefs.'};

  const target=new URL(/^https?:\/\//i.test(input)?input:'https://'+input);await publicHost(target.hostname);
  if(slug==='sitemap-data'||slug==='sitemap-checker')return {result:await sitemapContent(target.href)};
  if(slug==='indexnow-tester'){
   if(!/^[a-zA-Z0-9-]{8,128}$/.test(second))throw new Error('Enter an IndexNow key of 8–128 letters, numbers, or hyphens.');
   const keyURL=new URL('/'+second+'.txt',target);const key=await safeFetch(keyURL.href);
   return {result:{url:key.url,status:key.status,keyMatches:key.status===200&&key.body.trim()===second,submissionEnabled:false,note:'Checks the key file only. No URLs were sent to search engines.'}};
  }
  if(slug==='dns-lookup'||slug==='email-auth-checker'){
   const host=target.hostname;const result=slug==='dns-lookup'?await Promise.allSettled([resolve4(host),resolve6(host),resolveMx(host),resolveNs(host),resolveTxt(host),resolveCname(host),resolveSoa(host)]):await Promise.allSettled([resolveMx(host),resolveTxt(host),resolveTxt('_dmarc.'+host),resolveTxt((second||'default')+'._domainkey.'+host)]);
   const keys=slug==='dns-lookup'?['A','AAAA','MX','NS','TXT','CNAME','SOA']:['MX','TXT (SPF)','DMARC','DKIM selector '+(second||'default')];return{result:Object.fromEntries(result.map((r,i)=>[keys[i],r.status==='fulfilled'?r.value:'No records found']))};
  }
  if(slug==='whois-lookup'){const r=await safeFetch('https://rdap.org/domain/'+encodeURIComponent(target.hostname));if(r.status!==200)throw new Error('No RDAP registration record was returned.');const data=JSON.parse(r.body);return{result:{domain:data.ldhName,status:data.status,events:data.events,nameservers:data.nameservers?.map((n:{ldhName:string})=>n.ldhName)}};}
  if(slug==='page-speed-checker'){const endpoint='https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url='+encodeURIComponent(target.href)+'&category=performance&category=accessibility&category=best-practices&category=seo&strategy='+(second==='desktop'?'desktop':'mobile')+(process.env.PAGESPEED_API_KEY?'&key='+encodeURIComponent(process.env.PAGESPEED_API_KEY):'');const r=await safeFetch(endpoint,0,{timeout:60000,maxBytes:8_000_000});const data=JSON.parse(r.body);if(data.error)throw new Error('PageSpeed quota is unavailable. Configure PAGESPEED_API_KEY or use Google PageSpeed Insights.');return{result:{scores:Object.fromEntries(Object.entries(data.lighthouseResult?.categories??{}).map(([k,v])=>[k,Math.round(((v as {score:number}).score??0)*100)])),metrics:data.lighthouseResult?.audits?.metrics?.details?.items?.[0],fieldData:data.loadingExperience}};}
  if(slug==='geo-checker'){
   const paths=['/llms.txt','/ai.txt','/robots.txt','/sitemap.xml','/.well-known/mcp.json'];const checks=await Promise.all(paths.map(async p=>{try{const r=await safeFetch(new URL(p,target).href);const content=r.body.trim();return{file:p,status:r.status,available:r.status===200&&!!content&&!/^\s*<!doctype html|^\s*<html/i.test(content)};}catch{return{file:p,status:0,available:false};}}));const page=await safeFetch(target.href);return{result:{checks,jsonLd:page.body.includes('application/ld+json'),note:'Readiness checks only; no AI citation or search ranking is inferred.'}};
  }
  if(slug==='website-compare'){if(!second)throw new Error('Enter a second website.');const[a,b]=await Promise.all([safeFetch(target.href),safeFetch(second)]);const reports=await Promise.all([a,b].map(async page=>{let robots=null;try{robots=await safeFetch(new URL('/robots.txt',page.url).href);}catch{}return buildSeoReport(page,robots);}));return{result:{comparison:reports.map(p=>({website:p.url,score:p.score,title:p.title,description:p.description,h1:p.h1.join(' · '),canonical:p.canonical})),checks:reports[0].checks.map((c,i)=>({check:c.name,first:c.pass,second:reports[1].checks[i].pass})),note:'Domain Rating is not included.'}};}
  const r=await safeFetch(slug==='robots-txt-tester'?new URL('/robots.txt',target).href:slug==='llms-txt-validator'?new URL('/llms.txt',target).href:slug==='sitemap-checker'&&!/\.xml(?:\.gz)?$/i.test(target.pathname)?new URL('/sitemap.xml',target).href:target.href,0,slug==='ssl-checker'?{freshTLS:true}:{});
  if(slug==='website-down-checker'||slug==='redirect-checker')return{result:{finalURL:r.url,status:r.status,responseMs:r.ms,reachable:r.status>=200&&r.status<400,chain:r.chain,note:'One server vantage point. HTTPS redirects only; meta refresh redirects are not followed.'}};
  if(slug==='ssl-checker')return{result:{url:r.url,trusted:true,...r.certificate,note:r.certificate?'TLS certificate validation succeeded.':'TLS succeeded, but certificate details were unavailable.'}};
  if(slug==='http-header-checker')return{result:{url:r.url,status:r.status,responseMs:r.ms,checks:['strict-transport-security','content-security-policy','x-content-type-options','referrer-policy','permissions-policy'].map(name=>({header:name,present:!!r.headers[name]})),headers:r.headers}};
  if(slug==='robots-txt-tester')return{result:{status:r.status,...checkRobots(r.body,second||'/',extras.agent||'*'),...(r.status===200?{}:{allowed:null,matchedRule:'Not evaluated: robots.txt was unavailable'}),content:r.body.slice(0,50000),note:r.status===200?'Rules are evaluated from the fetched robots.txt.':'No successful robots.txt response. Rule results are not authoritative.'}};
  if(slug==='llms-txt-validator')return{result:{status:r.status,...checkLlms(r.body,r.status)}};
  if(slug==='sitemap-checker')return{result:{status:r.status,url:r.url,root:/<(urlset|sitemapindex)\b/i.exec(r.body)?.[1]??'Not a sitemap',entries:[...r.body.matchAll(/<loc\b[^>]*>/gi)].length,content:r.body.slice(0,100000),note:'This checks one sitemap file; index children are not included.'}};
  const data=inspect(r.body,r.url);
  if(slug==='seo-checker'){
   let robots=null;try{robots=await safeFetch(new URL('/robots.txt',r.url).href);}catch{}
   return {result:buildSeoReport(r,robots)};
  }
  if(slug==='meta-tags-checker')return{result:{title:data.title,canonical:data.canonical,meta:data.meta.map(m=>({...m,content:decodeHtml(m.content)}))}};
  if(slug==='canonical-url-checker')return{result:{finalURL:r.url,canonical:data.canonical,matches:data.canonical?new URL(data.canonical,r.url).href===r.url:false}};
  if(slug==='heading-analyzer')return{result:{h1Count:data.headings.filter(h=>h.level===1).length,warnings:[...(data.headings.filter(h=>h.level===1).length!==1?['Use exactly one H1.']:[]),...data.headings.filter((h,i)=>i>0&&h.level>data.headings[i-1].level+1).map(h=>'Skipped heading level before: '+h.text)],headings:data.headings}};
  if(slug==='dofollow-nofollow-checker')return{result:data.links.filter(l=>{try{return /^https?:$/.test(new URL(l.href,r.url).protocol);}catch{return false;}}).map(l=>({...l,href:new URL(l.href,r.url).href,external:new URL(l.href,r.url).hostname!==new URL(r.url).hostname,type:/sponsored/i.test(l.rel)?'sponsored':/ugc/i.test(l.rel)?'ugc':/nofollow/i.test(l.rel)?'nofollow':'dofollow'})).slice(0,200)};
  if(slug==='image-alt-checker')return{result:[...r.body.matchAll(/<img\b[^>]*>/gi)].slice(0,200).map(m=>({src:attr(m[0],'src'),alt:attr(m[0],'alt'),hasAlt:/\balt\s*=/i.test(m[0])}))};
  if(slug==='hreflang-checker')return{result:[...r.body.matchAll(/<link\b[^>]*>/gi)].filter(m=>attr(m[0],'hreflang')).map(m=>({language:attr(m[0],'hreflang'),href:attr(m[0],'href')}))};
  if(slug==='schema-markup-checker')return{result:[...r.body.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map(m=>{try{return JSON.parse(m[1]);}catch{return{error:'Invalid JSON-LD',raw:m[1].slice(0,1000)};}})};
  if(slug==='webpage-to-markdown')return{result:{html:r.body,url:r.url}};
  if(slug==='broken-link-checker'){const urls=[...new Set(data.links.map(l=>{try{return new URL(l.href,r.url).href;}catch{return '';}}).filter(u=>u.startsWith('https://')))].slice(0,10);const checks=[];for(const url of urls){try{const result=await safeFetch(url);checks.push({url,status:result.status});}catch(e){checks.push({url,error:(e as Error).message});}}return{result:{checked:checks,note:'First 10 public HTTPS links; each destination is validated before fetching.'}};}
  return{result:{status:r.status,responseMs:r.ms,...data,links:undefined}};
 }catch(e){return{error:(e as Error).message||'Could not check that website.'};}
}
