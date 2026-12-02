import {cache} from 'react';
import { sql } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { redirect } from 'next/navigation';

export type ProfileData = Record<string, string>;
export async function signedIn(next = '/dashboard') {
  const user = await getCurrentUser();
  if (!user) redirect(`/auth/sign-in?next=${encodeURIComponent(next)}`);
  return user;
}

export async function getProfile(userId: string) {
  const rows = await sql`select username, data, preferences from maker_profiles where user_id = ${userId}`;
  return { username: String(rows[0]?.username ?? ''), data: (rows[0]?.data ?? {}) as ProfileData, preferences: (rows[0]?.preferences ?? {}) as Record<string, boolean> };
}

export const getExtra=cache(async function getExtra(productId: string): Promise<Record<string, unknown>> {
  const rows = await sql`select data from product_details where product_id = ${productId}`;
  const {pendingRevision:_private,moderation:_review,...published}=(rows[0]?.data??{}) as Record<string,unknown>;
  return published;
});

export async function getComments(productId: string) {
  return sql`select id, user_id, author_name, body, created_at from comments where product_id = ${productId} order by created_at desc limit 100`;
}

export async function analytics(userId: string,days=30) {
  const since=new Date(Date.now()-(days-1)*86400000).toISOString().slice(0,10);
  return sql`select p.id, p.name, p.slug, p.status,
    (select count(*)::int from product_events e where e.product_id=p.id and kind='view' and e.day>=${since}) as views,
    (select count(*)::int from product_events e where e.product_id=p.id and kind='click' and e.day>=${since}) as clicks,
    (select count(*)::int from votes v join launches l on l.id=v.launch_id where l.product_id=p.id) + coalesce((select sum(seed_upvotes)::int from launches l where l.product_id=p.id),0) as upvotes,
    (select count(*)::int from reviews r where r.product_id=p.id and r.status='visible') as reviews
    from products p where p.maker_id=${userId} order by p.created_at desc`;
}

export async function getNotifications(userId: string) {
  return sql`select id, message, href, read, created_at from notifications where user_id=${userId} order by created_at desc limit 100`;
}

export function streakFromDays(days: string[]) {
  const unique = [...new Set(days)].sort().reverse();
  const today = new Date().toISOString().slice(0,10);
  const previous = (day: string) => new Date(Date.parse(day+'T00:00:00Z')-86400000).toISOString().slice(0,10);
  let run=0, best=0, last='', current=0;
  for(const day of unique) { run=last && previous(last)===day ? run+1 : 1; best=Math.max(best,run); last=day; }
  if(unique[0]===today || unique[0]===previous(today)) {
    current=1;
    for(let i=1;i<unique.length && previous(unique[i-1])===unique[i];i++) current++;
  }
  return {current,best,today:unique.includes(today)};
}

export async function getStreak(userId: string) {
  const [days, progress] = await Promise.all([
    sql`select day from engagement_days where user_id=${userId} order by day desc`,
    sql`select (select count(distinct l.product_id)::int from votes v join launches l on l.id=v.launch_id where v.user_id=${userId} and v.created_at >= date_trunc('day',now() at time zone 'UTC') at time zone 'UTC') as votes,
    (select count(*)::int from comments c where c.user_id=${userId} and c.created_at >= date_trunc('day',now() at time zone 'UTC') at time zone 'UTC') as comments`,
  ]);
  return {...streakFromDays(days.map(d=>String(d.day))), days:days.map(d=>String(d.day)), votes:Number(progress[0]?.votes ?? 0), comments:Number(progress[0]?.comments ?? 0)};
}

export async function recordEngagement(userId: string) {
  await sql`insert into engagement_days (user_id,day) select ${userId}::uuid,to_char(now() at time zone 'UTC','YYYY-MM-DD')
    where (select count(distinct l.product_id) from votes v join launches l on l.id=v.launch_id where v.user_id=${userId} and v.created_at >= date_trunc('day',now() at time zone 'UTC') at time zone 'UTC') >= 3
    or exists(select 1 from comments c where c.user_id=${userId} and c.created_at >= date_trunc('day',now() at time zone 'UTC') at time zone 'UTC')
    on conflict do nothing`;
}

export async function publicMakers() {
  return sql`select mp.user_id,mp.username,mp.data,count(p.id)::int as products from maker_profiles mp join products p on p.maker_id=mp.user_id and p.status='approved'
    where mp.username is not null group by mp.user_id,mp.username,mp.data order by products desc,mp.username`;
}

export async function taxonomyProducts() {
  return sql`select p.id,p.slug,p.maker_id,d.data from products p left join product_details d on d.product_id=p.id where p.status='approved'`;
}
