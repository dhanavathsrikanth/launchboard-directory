import {sql} from './db';
import {directories,posts} from './resources';
import {toolCatalog} from './tool-catalog';
import {slugifyCategory} from './site';
export const publicPaths=['/','/products','/categories','/directories','/directories/leaderboard','/top','/recent','/week','/makers','/tags','/tech','/platform','/alternatives','/country','/compare','/tools','/blog','/about','/why','/faq','/pricing','/feeds','/mcp','/cli','/listing-policy','/privacy','/terms','/newsletter','/embed','/upcoming','/stats','/streaks','/affiliates','/refund-policy','/cookies'];
export async function discoveryEntries(){
 const [products,categories,taxonomy,makerRows,weeks]=await Promise.all([
  sql`select slug,name,updated_at,(select count(*) from reviews r where r.product_id=products.id and r.status='visible') as review_count from products where status='approved' order by slug`,
  sql`select c.slug,c.name from categories c where exists(select 1 from product_categories pc join products p on p.id=pc.product_id where pc.category_id=c.id and p.status='approved') order by c.slug`,
  sql`select d.data from product_details d join products p on p.id=d.product_id where p.status='approved'`,
  sql`select distinct mp.username,mp.data from maker_profiles mp join products p on p.maker_id=mp.user_id where p.status='approved' and mp.username is not null`,
  sql`select distinct l.year,l.week from launches l join products p on p.id=l.product_id where p.status='approved' and (l.year*100+l.week)<=(extract(isoyear from now())::int*100+extract(week from now())::int)`]);
 const entries:{path:string;name:string;modified?:string|Date}[]=publicPaths.map(path=>({path,name:path==='/'?'Launchboard':path.slice(1)}));
 for(const p of products){entries.push({path:'/products/'+p.slug,name:String(p.name),modified:new Date(String(p.updated_at))});if(Number(p.review_count)>0)entries.push({path:'/products/'+p.slug+'/reviews',name:String(p.name)+' reviews',modified:new Date(String(p.updated_at))});}
 for(const c of categories)entries.push({path:'/categories/'+c.slug,name:String(c.name)});
 for(const d of directories)entries.push({path:'/directories/'+d.slug,name:d.name});
 for(const p of posts)entries.push({path:'/blog/'+p.slug,name:p.title,...(p.updated?{modified:p.updated}:{})});
 for(const t of toolCatalog)entries.push({path:'/tools/'+t.slug,name:t.title});
 for(const m of makerRows){if(m.username)entries.push({path:'/makers/'+m.username,name:String(m.username)});const country=(m.data as Record<string,string>)?.country;if(country)entries.push({path:'/country/'+slugifyCategory(country),name:country});}
 for(const row of taxonomy)for(const [key,root] of [['tags','tags'],['tech','tech'],['platforms','platform'],['alternatives','alternatives']]){const values=(row.data as Record<string,unknown>)?.[key];if(Array.isArray(values))for(const value of values)if(typeof value==='string'&&slugifyCategory(value))entries.push({path:`/${root}/${slugifyCategory(value)}`,name:root==='alternatives'?value+' alternatives':value});}
 for(const w of weeks)entries.push({path:`/week/${w.year}/${w.week}`,name:`Week ${w.week}, ${w.year}`});
 return [...new Map(entries.map(entry=>[entry.path,entry])).values()];
}
