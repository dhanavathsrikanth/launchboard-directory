import { sql } from './index';
import { FREE_LAUNCHES_PER_WEEK, hasLaunchStarted, launchCandidates, launchWeekOptions } from '../launch-policy';

// Every application approval takes this transaction lock BEFORE the capacity
// query. With READ COMMITTED, that next statement sees the previous approval.
// A lock inside the count statement would retain a stale statement snapshot.
export function launchCapacityLock(){return sql`select pg_advisory_xact_lock(731025,25)`;}

export function launchCapacityCandidates(requested:unknown){
 return JSON.stringify(launchCandidates(requested).map(({year,week})=>({year,week})));
}
export { FREE_LAUNCHES_PER_WEEK };

export async function getLaunchWeekOptions(){
 const rows=await sql`select l.year,l.week,count(*)::int as count from launches l
   join products p on p.id=l.product_id where not l.premium and p.status='approved'
   and (l.year,l.week)>=(extract(isoyear from now() at time zone 'UTC')::int,extract(week from now() at time zone 'UTC')::int)
   group by l.year,l.week`;
 return launchWeekOptions(rows.map(r=>({year:Number(r.year),week:Number(r.week),count:Number(r.count)})));
}

export async function productLaunchIsOpen(productId:string){
 const rows=await sql`select p.status,(select l.year::text||'-W'||lpad(l.week::text,2,'0') from launches l where l.product_id=p.id order by l.year desc,l.week desc limit 1) as week from products p where p.id=${productId}::uuid`;
 return rows[0]?.status==='approved'&&hasLaunchStarted(String(rows[0]?.week??''));
}
