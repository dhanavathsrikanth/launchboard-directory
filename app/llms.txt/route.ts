import { after } from 'next/server';
import {discoveryEntries} from '@/lib/discovery';
import {SITE} from '@/lib/site';
import {absoluteUrl} from '@/lib/seo';
import { classifyUserAgent } from '@/lib/agent-telemetry';
import { clientKeyFromHeaders, recordLlmsTxtBotHit } from '@/lib/agent-telemetry-db';
export const dynamic='force-dynamic';
export async function GET(request: Request){
 const ua=classifyUserAgent(request.headers.get('user-agent'),request.headers.get('accept'));
 if(ua.isAiOrMachine&&!ua.isInternal){
  const clientKey=clientKeyFromHeaders(request.headers);
  after(()=>recordLlmsTxtBotHit({family:ua.family,intent:ua.intentClass==='crawler_index'?'crawler_index':'leaderboard_hit',clientKey}));
 }
 const entries=await discoveryEntries();const clean=(value:string)=>value.replace(/[\r\n\[\]]/g,' ').trim();
 const lines=[`# ${SITE.name}`,'',`> ${SITE.description}`,'',`${SITE.name} is a startup product directory with reviewed product submissions and weekly launch boards. Product facts are supplied by makers; votes are community activity, not independent quality ratings. Ordinary approved listing links are crawlable; advertisements are qualified separately.`,'','## Directory and policy',`- [Startup products](${absoluteUrl('/products')})`,`- [Categories](${absoluteUrl('/categories')})`,`- [Listing and backlink policy](${absoluteUrl('/listing-policy')})`,''];
 for(const [title,prefix] of [['Approved products','/products/'],['Software categories','/categories/'],['Guides','/blog/'],['Tools','/tools/'],['Directory references','/directories/']]){lines.push('## '+title,'');for(const entry of entries.filter(e=>e.path.startsWith(prefix)))lines.push(`- [${clean(entry.name)}](${absoluteUrl(entry.path)})`);lines.push('');}
 lines.push('## Machine-readable interfaces',`- [Sitemap](${absoluteUrl('/sitemap.xml')})`,`- [Catalog API](${absoluteUrl('/api/v1/products')})`,`- [MCP documentation](${absoluteUrl('/mcp')})`,`- [OpenAPI](${absoluteUrl('/openapi.json')})`,'');
 return new Response(lines.join('\n'),{headers:{'content-type':'text/plain; charset=utf-8','cache-control':'public, max-age=0, s-maxage=300','x-robots-tag':SITE.indexable?'index, follow':'noindex, follow'}});
}
