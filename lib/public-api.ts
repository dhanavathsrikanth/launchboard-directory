import {getPublicProduct,publicCatalog,publicFactsForRows} from './public-catalog';
import { getBoard,getLatestWeek,getProductBySlug,listProducts } from '@/lib/db/queries';
import { directories,posts } from '@/lib/resources';
import { SITE } from '@/lib/site';
export const xmlEscape=(v:unknown)=>String(v??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]!));
export async function apiData(name:string,args:Record<string,unknown>={}){
 const limit=Math.max(1,Math.min(100,Math.floor(Number(args.limit)||20)));
 if(name==='search')return publicCatalog({q:typeof args.q==='string'?args.q.slice(0,200):undefined,category:typeof args.category==='string'?args.category:undefined,limit,offset:Math.max(0,Math.min(1000000,Math.floor(Number(args.offset)||0)))});
 if(name==='leaderboard'){const latest=await getLatestWeek();return latest?getBoard(latest.year,latest.week).then(rows=>rows.slice(0,limit)):[];}
 if(name==='product'){const p=await getPublicProduct(String(args.slug??'').slice(0,200));if(!p)throw new Error('Product not found');return p.facts;}
 if(name==='directories')return directories.slice(0,limit);
 throw new Error('Unknown endpoint');
}
export async function feed(type:'products'|'launches'|'blog',format='rss'){
 const productRows=type==='blog'?[]:type==='launches'?await apiData('leaderboard',{limit:50}) as Awaited<ReturnType<typeof listProducts>>:await listProducts({sort:'newest',limit:50});
 const items=type==='blog'?posts.map(p=>({id:SITE.url+'/blog/'+p.slug,title:p.title,description:p.description,updated:p.updated?new Date(p.updated).toISOString():undefined})):productRows.map(p=>({id:SITE.url+'/products/'+p.slug,title:p.name,description:p.tagline,updated:p.updatedAt?.toISOString()??p.createdAt?.toISOString()}));
 if(format==='json')return Response.json({version:'https://jsonfeed.org/version/1.1',title:SITE.name+' journal',home_page_url:SITE.url,feed_url:SITE.url+'/blog/feed.json',items:items.map(p=>({id:p.id,url:p.id,title:p.title,content_text:p.description}))});
 const body=format==='atom'?`<?xml version="1.0" encoding="UTF-8"?><feed xmlns="http://www.w3.org/2005/Atom"><id>${SITE.url}/${type}</id><title>${SITE.name} ${type}</title><updated>${items.map(p=>p.updated).filter(Boolean).sort().at(-1)??'2026-01-01T00:00:00.000Z'}</updated>${items.filter(p=>p.updated).map(p=>`<entry><id>${xmlEscape(p.id)}</id><title>${xmlEscape(p.title)}</title><link href="${xmlEscape(p.id)}"/>${p.updated?`<updated>${p.updated}</updated>`:''}<summary>${xmlEscape(p.description)}</summary></entry>`).join('')}</feed>`:`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${SITE.name} ${type}</title><link>${SITE.url}</link><description>Discover products and maker stories.</description>${items.map(p=>`<item><guid>${xmlEscape(p.id)}</guid><title>${xmlEscape(p.title)}</title><link>${xmlEscape(p.id)}</link><description>${xmlEscape(p.description)}</description></item>`).join('')}</channel></rss>`;
 return new Response(body,{headers:{'content-type':format==='atom'?'application/atom+xml; charset=utf-8':'application/rss+xml; charset=utf-8','cache-control':'public,max-age=300'}});
}
