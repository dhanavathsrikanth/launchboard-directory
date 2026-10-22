import {safeFetch} from './safe-fetch';
import {decodeHtml} from './seo-audit';
export async function sitemapContent(input:string){
 const target=new URL(/^https:\/\//i.test(input)?input:'https://'+input);const queue:string[]=[];const files:{url:string;status:number;entries:number;error?:string}[]=[];const entries:string[]=[];const seen=new Set<string>();
 if(/\.xml(?:\.gz)?$/i.test(target.pathname))queue.push(target.href);
 else{try{const robots=await safeFetch(new URL('/robots.txt',target).href);if(robots.status===200)for(const match of robots.body.matchAll(/^\s*Sitemap:\s*(\S+)/gim))queue.push(match[1]);}catch{}queue.push(new URL('/sitemap.xml',target).href,new URL('/sitemap_index.xml',target).href);}
 while(queue.length&&seen.size<8&&entries.length<2000){const url=queue.shift()!;if(seen.has(url))continue;seen.add(url);try{const r=await safeFetch(url);if(r.status!==200||!/<(?:urlset|sitemapindex)\b/i.test(r.body)){files.push({url,status:r.status,entries:0,error:'No successful XML sitemap returned'});continue;}
 const index=/<sitemapindex\b/i.test(r.body);const locs=[...r.body.matchAll(/<loc\b[^>]*>([\s\S]*?)<\/loc>/gi)].map(m=>decodeHtml(m[1].trim()));
 files.push({url:r.url,status:r.status,entries:locs.length});if(index)queue.push(...locs);else entries.push(...[...r.body.matchAll(/<url\b[^>]*>[\s\S]*?<\/url>/gi)].map(m=>m[0]).slice(0,2000-entries.length));
 }catch(e){files.push({url,status:0,entries:0,error:(e as Error).message});}}
 if(!entries.length)throw new Error('No page URLs were found in the sitemap files. Paste sitemap XML directly or check the public sitemap URL.');
 return {content:'<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+entries.join('\n')+'</urlset>',files,sampleLimit:2000,fileLimit:8,truncated:queue.length>0||entries.length===2000};
}
