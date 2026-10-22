import {discoveryEntries} from '@/lib/discovery';
import {SITE} from '@/lib/site';
import {absoluteUrl} from '@/lib/seo';
export const dynamic='force-dynamic';
export async function GET(){
 const entries=await discoveryEntries();const clean=(value:string)=>value.replace(/[\r\n\[\]]/g,' ').trim();
 const lines=[`# ${SITE.name}`,'',`> ${SITE.description}`,'',`${SITE.name} is a startup product directory with reviewed product submissions and weekly launch boards. Product facts are supplied by makers; votes are community activity, not independent quality ratings. Ordinary approved listing links are crawlable; advertisements are qualified separately.`,'','## Directory and policy',`- [Startup products](${absoluteUrl('/products')})`,`- [Categories](${absoluteUrl('/categories')})`,`- [Listing and backlink policy](${absoluteUrl('/listing-policy')})`,''];
 for(const [title,prefix] of [['Approved products','/products/'],['Software categories','/categories/'],['Guides','/blog/'],['Tools','/tools/'],['Directory references','/directories/']]){lines.push('## '+title,'');for(const entry of entries.filter(e=>e.path.startsWith(prefix)))lines.push(`- [${clean(entry.name)}](${absoluteUrl(entry.path)})`);lines.push('');}
 lines.push('## Machine-readable interfaces',`- [Sitemap](${absoluteUrl('/sitemap.xml')})`,`- [Catalog API](${absoluteUrl('/api/v1/products')})`,`- [MCP documentation](${absoluteUrl('/mcp')})`,`- [OpenAPI](${absoluteUrl('/openapi.json')})`,'');
 return new Response(lines.join('\n'),{headers:{'content-type':'text/plain; charset=utf-8','cache-control':'public, max-age=0, s-maxage=300','x-robots-tag':'index, follow'}});
}
