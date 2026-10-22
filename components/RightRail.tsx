import Link from 'next/link';
import { getBoard,getWeekList } from '@/lib/db/queries';
import { Icon } from './Icons';

export async function RightRail(){
 const weeks=await getWeekList(2); const past=weeks[1]??weeks[0];
 const entries=past?await getBoard(past.year,past.week):[];
 const promoted=entries.find(p=>p.premiumListing);
 return <aside className="right-rail" aria-label="Community highlights"><div className="rail-sticky"><div className="rail-toolbar"><Link href="/pricing#advertise">⚑ Advertise</Link><Link href="/dashboard/streaks" aria-label="Your streak">♨</Link></div>{promoted&&<article className="promoted-card"><img src={promoted.logoUrl} alt="" width={36} height={36}/><Link href={`/products/${promoted.slug}`} rel="sponsored" className="float-right button-dark-small">Visit ↗</Link><h3>{promoted.name}</h3><p>{promoted.tagline}</p><div className="card-meta"><Link href="/pricing#advertise">Advertise ↗</Link><span>Promoted</span></div></article>}<Link href="/pricing#advertise" className="advertise-card"><span>⚑</span><strong>Your ad here</strong><small>Reach makers discovering their next tool</small></Link><div className="rail-label"><Icon name="trophy" className="h-3 w-3 text-amber-500"/><strong>{weeks[1]?"Last week’s best":"Community favourites"}</strong><Link href={past?`/week/${past.year}/${past.week}`:'/top'} aria-label="View leaderboard">→</Link></div>{entries.slice(0,3).map((p,i)=><Link className="rail-product" key={p.id} href={`/products/${p.slug}`}><img src={p.logoUrl} alt="" width={44} height={44}/><span><strong>{p.name} <small>{['🥇','🥈','🥉'][i]}</small></strong><small>{p.tagline}</small></span><em>♨ {p.upvotes}</em></Link>)}<div className="rail-discover"><p className="section-label">Keep exploring</p>{[['Top 100','/top'],['Recently launched','/recent'],['Compare products','/compare'],['Browse makers','/makers'],['Free launch tools','/tools']].map(([t,h])=><Link key={h} href={h}>{t}<span>↗</span></Link>)}</div></div></aside>;
}
