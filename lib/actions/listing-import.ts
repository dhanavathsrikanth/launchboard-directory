'use server';
import {getCurrentUser} from '@/lib/auth/session';
import {safeFetch} from '@/lib/safe-fetch';
import {decodeHtml} from '@/lib/seo-audit';
import {safeProductImage} from '@/lib/product-media';
import {structuredListingDetails, type ListingPrefill} from '@/lib/listing-prefill';
const recent=new Map<string,number>();
export async function importListingWebsite(value:string):Promise<{error?:string;name?:string;tagline?:string;description?:string;logoUrl?:string;website?:string;details?:ListingPrefill}>{
 const user=await getCurrentUser();if(!user)return {error:'Sign in to import a website.'};
 if(value.length>500)return {error:'Use a website URL under 500 characters.'};
 const now=Date.now();for(const [id,at] of recent)if(now-at>15_000)recent.delete(id);if(recent.has(user.id)||recent.size>1000)return {error:'Wait a few seconds before importing another website.'};recent.set(user.id,now);
 try{const page=await safeFetch(value,0,{maxBytes:5_000_000});if(page.status<200||page.status>=300)throw new Error(`The website returned HTTP ${page.status}. Enter your details manually or try again later.`);
  const html=page.body.replace(/<!--[\s\S]*?-->/g,'').replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
  const attr=(tag:string,key:string)=>{const m=new RegExp(`(?:\\s|^)${key}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`,'i').exec(tag);return decodeHtml(m?.[1]??m?.[2]??m?.[3]??'');};
  const metas=html.match(/<meta\b[^>]*>/gi)??[],meta=(key:string)=>metas.find(tag=>(attr(tag,'property')||attr(tag,'name')).toLowerCase()===key);
  const get=(key:string)=>attr(meta(key)??'','content').trim(),plain=(v:string)=>decodeHtml(v.replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim();
  const title=plain(get('og:site_name')||get('og:title')||/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]||new URL(page.url).hostname),description=plain(get('description')||get('og:description'));
  const details=structuredListingDetails(page.body,get('keywords'));
  const icon=(html.match(/<link\b[^>]*>/gi)??[]).find(tag=>/^(apple-touch-icon|icon)$/i.test(attr(tag,'rel'))&&!/\.ico(?:[?#]|$)/i.test(attr(tag,'href')));
  let logoUrl='';
  try {
    const source=details.logo||attr(icon??'','href')||get('og:image');
    if(source){
      const candidate=new URL(source,page.url);
      const image=await safeFetch(candidate.href,0,{binary:true,maxBytes:82_000,timeout:4000});
      const mime=String(image.headers['content-type']??'').split(';')[0].trim().toLowerCase();
      const data=`data:${mime};base64,${image.body}`;
      if(image.status===200&&safeProductImage(data))logoUrl=data;
    }
  } catch { /* Image failure should not block importing the listing text. */ }
  return {name:title.split(/\s[|–—]\s/)[0].slice(0,80),tagline:description.slice(0,140),description:description.slice(0,2000),logoUrl,website:page.url,details};
 }catch(error){return {error:error instanceof Error?error.message:'Could not import this website. Enter your details manually.'};}
}
