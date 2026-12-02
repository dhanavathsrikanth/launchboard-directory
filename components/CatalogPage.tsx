import { NativeSelect } from '@/components/ui/native-select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {safeProfileImage} from '@/lib/profile-input';
import Link from 'next/link';
import {StructuredData} from './StructuredData';
import {breadcrumbs,itemList} from '@/lib/seo';
import { notFound } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { listProducts,getWeekList,getBoard,getSiteStats,getProductBySlug,getMakerProducts,type BoardProduct } from '@/lib/db/queries';
import { taxonomyProducts,publicMakers,streakFromDays,getExtra } from '@/lib/directory-data';
import { ProductComparison } from './ProductComparison';
import { ComparisonPicker } from './ComparisonPicker';
import { sql } from '@/lib/db';
import { weekRange } from '@/lib/weeks';
import { slugifyCategory,PRICING_LABEL } from '@/lib/site';
import { directories } from '@/lib/resources';
import { PageHeading,EmptyState,AskAI,Section,StatGrid,LinkRow } from './DirectoryUI';
import { ProductRow } from './ProductRow';
import type { DiscoverySurface } from '@/lib/attribution';

export async function CatalogPage({path,query={}}:{path:string[];query?:Record<string,string>}) {
 const root=path[0],sub=path[1];
 const page=Math.max(1,Math.min(10000,parseInt(query.page??'1')||1));
 const pageLinks=(hasMore:boolean)=><nav aria-label="Collection pages" className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-7 text-sm">{page>1?<Link href={`?page=${page-1}`}>← Previous products</Link>:<span/>}{hasMore&&<Link href={`?page=${page+1}`}>More products →</Link>}</nav>;
 const user=await getCurrentUser();
 const rows=async(title:string,description:string,items:BoardProduct[],surface:DiscoverySurface='catalog_search',context='')=>{
  const hasMore=items.length>24;
  items=items.slice(0,24);
  const showDiscoverSwitch=['top','recent','upcoming'].includes(root);
  const totalVotes=items.reduce((sum,p)=>sum+p.upvotes,0);
  const freeOrOss=items.filter(p=>p.pricingType==='free'||p.pricingType==='open_source').length;
  const switchLinks=[
   ['Top 100','/top',root==='top'],
   ['Recently launched','/recent',root==='recent'],
   ['Upcoming','/upcoming',root==='upcoming'],
   ['All products','/products',false],
   ['Launch weeks','/week',false],
  ] as const;
  return <div className="full-width-page"><StructuredData data={breadcrumbs([{name:"Home",path:"/"},{name:title,path:"/"+path.join("/")}])}/><StructuredData data={itemList(items.map(p=>({name:p.name,path:"/products/"+p.slug})),title)}/><PageHeading title={title} description={description} action={showDiscoverSwitch?<Link href="/dashboard/products/new" className="button-primary">Submit product ↗</Link>:undefined}/>{showDiscoverSwitch&&<StatGrid stats={[{label:'Shown on page',value:items.length},{label:root==='upcoming'?'Open source / Free':'Votes on page',value:root==='upcoming'?freeOrOss:totalVotes},{label:'Page',value:`#${page}`}]}/>}{showDiscoverSwitch&&<nav aria-label="Catalog views" className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-gray-200 bg-gray-50/70 px-4 py-3 sm:px-7">{switchLinks.map(([label,href,active])=><Link key={href} href={href} className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${active?'border-gray-900 bg-gray-900 text-white':'border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50'}`}>{label}</Link>)}</nav>}<AskAI title={title} path={'/'+path.join('/')}/>{items.length?items.map((p,i)=><ProductRow key={p.id} product={p} rank={(page-1)*24+i+1} isAuthed={!!user} surface={surface} context={context}/>):<EmptyState title="No launches here yet" description="New products will appear here once their listings are approved." href="/dashboard/products/new" label="Submit a launch"/>}{pageLinks(hasMore)}</div>;
 };
 if(['top','recent','upcoming'].includes(root)) {
  let products=await listProducts({userId:user?.id,sort:root==='recent'?'newest':undefined,limit:25,offset:(page-1)*24,upcoming:root==='upcoming'});
  if(root==='top')products=products.slice(0,Math.max(0,100-(page-1)*24));
  return rows(root==='top'?'Top 100 products':root==='recent'?'Recently launched':'Upcoming launches',root==='top'?'Community favourites, ranked by all-time upvotes.':root==='recent'?'The newest approved products in the directory.':'Approved products scheduled for a future launch week.',products,'catalog_search',root);
 }
 if(root==='week'&&!sub){
  const weeks=await getWeekList(104);
  const weekBoards=await Promise.all(weeks.map(async w=>{const board=await getBoard(w.year,w.week);return {week:w,productsCount:board.length,votesCount:board.reduce((s,p)=>s+p.upvotes,0)};}));
  const totalBoardLaunches=weekBoards.reduce((s,b)=>s+b.productsCount,0);
  const latestWeek=weeks[0];
  return <div className="full-width-page"><PageHeading title="Launch weeks" description="Every weekly board has a permanent home. Revisit a week to see its launches." action={<Link href="/" className="button-secondary">This week&apos;s board ↗</Link>}/><StatGrid stats={[{label:'Weekly boards',value:weeks.length},{label:'Total launches',value:totalBoardLaunches},{label:'Latest week',value:latestWeek?`W${latestWeek.week}, ${latestWeek.year}`:'—'}]}/>{weekBoards.length?weekBoards.map(({week:w,productsCount,votesCount})=><LinkRow key={`${w.year}-${w.week}`} href={`/week/${w.year}/${w.week}`} title={`Week ${w.week}, ${w.year}`} description={weekRange(w)} count={`${productsCount} products · ${votesCount} votes`} icon="▦"/>):<EmptyState title="No archived launch weeks yet" description="Weekly launch boards appear here once approved products ship." href="/dashboard/products/new" label="Launch your product"/>}</div>;
 }
 if(root==='stats'){const stats=await getSiteStats();return <div className="full-width-page"><PageHeading title="Platform stats" description="Live numbers from our catalog. No borrowed audience or traffic claims."/><StatGrid stats={Object.entries(stats).map(([label,value])=>({label,value}))}/><Section title="Cite these numbers"><Table className="data-table"><TableHeader><TableRow><TableHead>Metric</TableHead><TableHead>Value</TableHead><TableHead>Source</TableHead></TableRow></TableHeader><TableBody>{Object.entries(stats).map(([k,v])=><TableRow key={k}><TableCell>{k}</TableCell><TableCell>{v}</TableCell><TableCell><Link href={k==='makers'?'/makers':'/products'}>{k==='makers'?'/makers':'/products'}</Link></TableCell></TableRow>)}</TableBody></Table></Section></div>;}
 if(root==='directories'){
  const selected=directories.find(d=>d.slug===sub);
  if(sub&&sub!=='leaderboard'&&!selected) notFound();
  if(selected) return <div className="full-width-page"><StructuredData data={breadcrumbs([{name:"Home",path:"/"},{name:"Startup directories",path:"/directories"},{name:selected.name,path:"/directories/"+selected.slug}])}/><PageHeading title={selected.name} description={`A ${selected.category.toLowerCase()} destination to consider for your product.`}/><StatGrid stats={[{label:'Reference DR',value:selected.dr},{label:'Pricing',value:selected.pricing},{label:'Link type',value:selected.dofollow?'Dofollow':'Nofollow'}]}/><div className="content-copy"><p>Reference snapshot observed October 21, 2026. Domain Rating is an Ahrefs metric. Pricing, eligibility, and link attributes can change; check the destination before submitting.</p><a className="button-primary no-underline! text-white!" target="_blank" rel="noopener noreferrer" href={selected.url}>Visit {selected.name} ↗</a><h2>Before you submit</h2><ul><li>Confirm that your product fits the site’s audience and listing rules.</li><li>Prepare a clear description, logo, website URL, and screenshots.</li><li>Track the listing and update it when your product changes.</li></ul></div></div>;
  let shown=directories.filter(d=>(!query.q||(d.name+' '+d.category).toLowerCase().includes(query.q.toLowerCase()))&&(!query.free||d.pricing==='Free')&&(!query.dofollow||d.dofollow));
  shown=shown.sort((a,b)=>query.sort==='az'?a.name.localeCompare(b.name):b.dr-a.dr);
  return <div className="full-width-page"><StructuredData data={itemList(shown.map(d=>({name:d.name,path:"/directories/"+d.slug})),"Startup submission directories")}/><StructuredData data={breadcrumbs([{name:"Home",path:"/"},{name:"Startup directories",path:"/directories"}])}/><PageHeading title={sub?'Domain Rating leaderboard':'Startup directories'} description="A curated starting list for your next submission round. Reference scores are dated snapshots, not live lookups." action={<Link className="button-secondary" href="/dashboard/directory-submissions">Get help ↗</Link>}/><StatGrid stats={[{label:'Directories',value:directories.length},{label:'Free listings',value:directories.filter(d=>d.pricing==='Free').length},{label:'Dofollow listed',value:directories.filter(d=>d.dofollow).length}]}/><form className="directory-form" method="get"><label>Search directories<Input name="q" defaultValue={query.q} placeholder="Search by name or category"/></label><div className="flex flex-wrap gap-4"><label className="check-label"><input type="checkbox" name="free" defaultChecked={!!query.free}/>Free only</label><label className="check-label"><input type="checkbox" name="dofollow" defaultChecked={!!query.dofollow}/>Dofollow only</label><NativeSelect aria-label="Sort directories" name="sort" defaultValue={query.sort??'dr'} className="directory-input" wrapperClassName="max-w-40"><option value="dr">Highest DR</option><option value="az">A – Z</option></NativeSelect><Button className="button-primary">Apply filters</Button></div></form><div className="table-scroll"><Table className="data-table"><TableHeader><TableRow><TableHead>Directory</TableHead><TableHead>DR</TableHead><TableHead>Pricing</TableHead><TableHead>Link</TableHead></TableRow></TableHeader><TableBody>{shown.map(d=><TableRow key={d.slug}><TableCell><Link href={`/directories/${d.slug}`}>{d.name}</Link><small className="block text-gray-400">{d.category}</small></TableCell><TableCell>{d.dr}</TableCell><TableCell>{d.pricing}</TableCell><TableCell>{d.dofollow?'Dofollow':'Nofollow'}</TableCell></TableRow>)}</TableBody></Table></div><p className="muted p-7">Domain Rating by Ahrefs · reference snapshot October 21, 2026. Confirm current details on each directory’s website.</p><section className="content-copy border-t border-gray-200"><h2>What is a startup submission directory?</h2><p>A startup submission directory is a place to publish a product or company profile. The destinations in this reference list serve different audiences and have different eligibility rules. Compare audience fit first, then check the official submission process, current price and final listing page.</p><h2>How to use this reference list</h2><ul><li>Choose directories whose visitors might actually need your product.</li><li>Read the official eligibility and review requirements before submitting.</li><li>Check current pricing and the actual link attributes on a live listing.</li><li>Keep a record of the published URL and measure useful visits.</li></ul><p>Domain Rating is an Ahrefs metric, not a Google quality score or a guarantee of referrals. Our figures are dated reference observations. A directory’s policies and link markup can change.</p><h2>Prepare a stronger submission</h2><p><Link href="/blog/choosing-startup-directories">Read the directory evaluation guide</Link>, <Link href="/tools/press-kit-generator">prepare a press kit</Link>, or <Link href="/products">browse approved startup products</Link> to see how listings describe real software.</p></section></div>;
 }
 if(root==='compare'){
  const allProductsRaw = await listProducts({limit: 100});
  const productOptions = allProductsRaw.map(p => ({ slug: p.slug, name: p.name, category: p.categories[0] }));

  if(sub){
    const split=sub.split('-vs-');
    if(split.length!==2)notFound();
    const [a, b] = await Promise.all([
      getProductBySlug(split[0], user?.id),
      getProductBySlug(split[1], user?.id),
    ]);
    if(!a||!b)notFound();

    const [extraA, extraB] = await Promise.all([
      getExtra(a.id),
      getExtra(b.id),
    ]);

    return (
      <div className="full-width-page">
        <StructuredData data={breadcrumbs([{name:"Home",path:"/"},{name:"Compare",path:"/compare"},{name:`${a.name} vs ${b.name}`,path:`/compare/${a.slug}-vs-${b.slug}`}])}/>
        <PageHeading title={`${a.name} vs ${b.name}`} description="Direct side-by-side comparison of product features, pricing, platforms, and community reception."/>
        <ProductComparison
          productA={a}
          productB={b}
          extraA={extraA}
          extraB={extraB}
          allProducts={productOptions}
        />
      </div>
    );
  }

  const pairs: [BoardProduct,BoardProduct][]=[];
  for(let i=0;i<allProductsRaw.length;i++)
    for(let j=i+1;j<allProductsRaw.length&&pairs.length<60;j++)
      if(allProductsRaw[i].categorySlugs.some(c=>allProductsRaw[j].categorySlugs.includes(c)))
        pairs.push([allProductsRaw[i],allProductsRaw[j]]);

  return (
    <div className="full-width-page">
      <StructuredData data={breadcrumbs([{name:"Home",path:"/"},{name:"Compare",path:"/compare"}])}/>
      <PageHeading title="Compare indie products" description="Explore side-by-side breakdowns of products in the same niche. Compare pricing models, supported platforms, and community responses."/>
      
      <div className="mb-8">
        <ComparisonPicker products={productOptions} currentA={query.a ?? ''} />
      </div>

      <div className="hub-grid">
        {pairs.map(([a,b])=> (
          <Link className="hub-card" key={a.slug+b.slug} href={`/compare/${a.slug}-vs-${b.slug}`}>
            <h2>{a.name} vs {b.name}</h2>
            <p>{a.categories.filter(c=>b.categories.includes(c)).join(' · ')}</p>
            <span>{a.upvotes+b.upvotes} community upvotes →</span>
          </Link>
        ))}
      </div>
    </div>
  );
 }
 if(root==='makers'||root==='country'){
  const makers=await publicMakers();
  const data=(m:typeof makers[number])=>(m.data??{}) as Record<string,string>;
  if(root==='makers'&&sub){const maker=makers.find(m=>m.username===sub);if(!maker)notFound();const profile=data(maker);const all=await listProducts({userId:user?.id,makerId:String(maker.user_id),limit:25,offset:(page-1)*24});const hasMore=all.length>24;all.splice(24);return <div className="full-width-page"><PageHeading title={[profile.firstName,profile.lastName].filter(Boolean).join(' ')||sub} description={profile.headline||'Independent maker'}/><div className="content-copy">{profile.image&&safeProfileImage(profile.image)&&<img src={profile.image} alt={`${profile.firstName||sub} profile picture`} width={72} height={72} className="mb-5 rounded-2xl object-cover"/>}<p>{profile.bio}</p><p>{[profile.company,profile.city,profile.country].filter(Boolean).join(' · ')}</p><div className="flex flex-wrap gap-3">{['website','twitter','github','linkedin'].filter(k=>profile[k]&&/^https?:\/\//.test(profile[k])).map(k=><a key={k} href={profile[k]} target="_blank" rel="noopener noreferrer">{k} ↗</a>)}</div></div><Section title="Products">{all.map((p,i)=><ProductRow key={p.id} product={p} rank={i+1} isAuthed={!!user} surface="taxonomy_hub" context={`makers:${sub}`}/>)}</Section>{pageLinks(hasMore)}</div>;}
  if(root==='country'&&!sub){const countries=[...new Set(makers.map(m=>data(m).country).filter(Boolean))];return <div className="full-width-page"><PageHeading title="Makers by country" description="Meet founders building around the world."/>{countries.length?countries.map(c=><LinkRow key={c} href={'/country/'+slugifyCategory(c)} title={c} count={makers.filter(m=>data(m).country===c).length}/>):<EmptyState title="A world of makers starts here" description="Add a country to your maker profile and launch a product to appear here." href="/dashboard/profile" label="Complete your profile"/>}</div>;}
  const filtered=root==='country'?makers.filter(m=>slugifyCategory(data(m).country??'')===sub):makers;
  if(sub&&root==='country'&&!filtered.length)notFound();
  return <div className="full-width-page"><PageHeading title={root==='country'?`Makers in ${data(filtered[0]).country}`:'Makers'} description="The people behind the products. Public profiles appear after a maker launches."/>{filtered.length?filtered.map(m=><LinkRow key={String(m.user_id)} href={'/makers/'+m.username} title={[data(m).firstName,data(m).lastName].filter(Boolean).join(' ')||String(m.username)} description={data(m).headline} count={`${m.products} products`} icon="♙"/>):<EmptyState title="Meet our first makers" description="Launch a product and complete your profile to join the community." href="/dashboard/profile" label="Create your maker profile"/>}</div>;
 }
 if(root==='streaks'){
  const days=await sql`select e.user_id,array_agg(e.day order by e.day desc) as days,mp.username,mp.data from engagement_days e left join maker_profiles mp on mp.user_id=e.user_id group by e.user_id,mp.username,mp.data`;
  const leaders=days.map(d=>({user_id:String(d.user_id),username:String(d.username??''),data:d.data,...streakFromDays(d.days as string[])})).sort((a,b)=>b.current-a.current||b.best-a.best);
  return <div className="full-width-page"><PageHeading title="Streak leaderboard" description="A little curiosity each day. Leave a comment or support three products to grow your streak." action={<Link className="button-primary" href="/dashboard/streaks">Your streak ↗</Link>}/><StatGrid stats={[{label:'Active streaks',value:leaders.filter(l=>l.current>0).length},{label:'Makers streaking',value:leaders.length},{label:'Longest streak',value:Math.max(0,...leaders.map(l=>l.best))}]}/>{leaders.length?leaders.map((l,i)=><LinkRow key={String(l.user_id)} href={l.username?'/makers/'+l.username:'/streaks'} title={String(((l.data??{}) as Record<string,string>).firstName||'Maker')} count={`${l.current} days · best ${l.best}`} icon={String(i+1)}/>):<EmptyState title="Start the first streak" description="Complete today’s goal to join the leaderboard." href="/dashboard/streaks" label="See today’s goal"/>}</div>;
 }
 if(['tags','tech','platform','alternatives'].includes(root)){
  const key=root==='platform'?'platforms':root;
  const meta=await taxonomyProducts();
  const values=(row:typeof meta[number])=>{const value=((row.data??{}) as Record<string,unknown>)[key];return Array.isArray(value)?value.filter(v=>typeof v==='string') as string[]:[];};
  const vocabulary=[...new Set(meta.flatMap(values))].sort((a,b)=>a.localeCompare(b));
  if(sub){const name=vocabulary.find(v=>slugifyCategory(v)===sub);if(!name)notFound();const products=await listProducts({limit:25,offset:(page-1)*24,userId:user?.id,taxonomy:{key,value:name}});return rows(root==='alternatives'?`${name} alternatives`:root==='tech'?`Built with ${name}`:name,`Approved products ${root==='alternatives'?'listed by their makers as alternatives to':root==='tech'?'built with':'tagged with'} ${name}.`,products,root==='alternatives'?'alternatives_hub':'taxonomy_hub',root==='alternatives'?sub:`${root}:${sub}`);}
  return <div className="full-width-page"><PageHeading title={({tags:'Product tags',tech:'Tech stack',platform:'Platforms',alternatives:'Alternatives'} as Record<string,string>)[root]} description="Discover products through the details their makers share."/><div className="hub-grid">{vocabulary.map(name=><Link className="hub-card" key={name} href={`/${root}/${slugifyCategory(name)}`}><h2>{root==='tags'?'#':''}{name}{root==='alternatives'?' alternatives':''}</h2><span>{meta.filter(r=>values(r).includes(name)).length} products →</span></Link>)}</div>{!vocabulary.length&&<EmptyState title="New ways to discover products" description="Makers can add tags, technologies, platforms, and alternatives when submitting a launch." href="/dashboard/products/new" label="Add your product"/>}</div>;
 }
 notFound();
}
