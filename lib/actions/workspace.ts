'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { sql } from '@/lib/db';
import { recordEngagement, signedIn } from '@/lib/directory-data';
import { getCurrentUser } from '@/lib/auth/session';
import {readProfile} from '@/lib/profile-input';

export type FormState = {error?: string; success?: string} | null;
const url = z.union([z.literal(''),z.url().max(500).refine(v=>/^https?:\/\//.test(v),'Use an http or https URL.')]);

export async function saveProfile(_: FormState, form: FormData): Promise<FormState> {
  const user=await signedIn('/dashboard/profile');
  const parsed=readProfile(form);if('error' in parsed)return parsed;
  const {data,username}=parsed;
  try {
    await sql`insert into maker_profiles (user_id,username,data) values (${user.id},${username||null},${JSON.stringify(data)}::jsonb)
      on conflict(user_id) do update set username=excluded.username,data=excluded.data,updated_at=now()`;
  } catch { return {error:'That username is unavailable. Choose another and try again.'}; }
  revalidatePath('/dashboard'); revalidatePath('/dashboard/profile'); revalidatePath('/makers');
  if(username)revalidatePath('/makers/'+username);
  return {success:'Profile saved.'};
}

const preferenceKeys=['upvotes','rankings','digest','updates','newsletter','streaks'] as const;
export async function savePreferences(_:FormState,form:FormData):Promise<FormState> {
  const user=await signedIn('/dashboard/settings');
  const prefs=Object.fromEntries(preferenceKeys.map(key=>[key,form.get(key)==='on']));
  await sql`insert into maker_profiles(user_id,preferences) values(${user.id},${JSON.stringify(prefs)}::jsonb)
    on conflict(user_id) do update set preferences=excluded.preferences,updated_at=now()`;
  revalidatePath('/dashboard/settings'); return {success:'Preferences saved.'};
}

export async function markNotificationsRead() {
  const user=await signedIn();
  await sql`update notifications set read=true where user_id=${user.id}`;
  revalidatePath('/dashboard/notifications');
}

export async function addComment(_:FormState,form:FormData):Promise<FormState> {
  const user=await signedIn();
  const id=String(form.get('productId')??'');
  const body=String(form.get('body')??'').trim();
  if(!z.uuid().safeParse(id).success || body.length<3 || body.length>2000) return {error:'Write a comment between 3 and 2,000 characters.'};
  if(/https?:\/\/|www\./i.test(body)) return {error:'Keep links out of the discussion.'};
  const product=await sql`select slug,maker_id from products where id=${id} and status='approved'`;
  if(!product[0]) return {error:'This product is not open for discussion.'};
  const recent=await sql`select id from comments where user_id=${user.id} and created_at>now()-interval '30 seconds' limit 1`;
  if(recent.length) return {error:'Wait a few seconds before adding another comment.'};
  await sql`insert into comments(product_id,user_id,author_name,body) values(${id},${user.id},${user.name},${body})`;
  if(product[0].maker_id && product[0].maker_id!==user.id) await sql`insert into notifications(user_id,message,href) values(${product[0].maker_id},${user.name+' commented on your product.'},${'/products/'+product[0].slug+'#comments'})`;
  await recordEngagement(user.id);
  revalidatePath('/products/'+product[0].slug); return {success:'Comment published.'};
}

export async function subscribe(_:FormState,form:FormData):Promise<FormState> {
  const email=String(form.get('email')??'').trim().toLowerCase();
  if(!z.email().max(254).safeParse(email).success) return {error:'Enter a valid email address.'};
  if(form.get('consent')!=='on') return {error:'Confirm that you want to receive the newsletter.'};
  await sql`insert into subscribers(email) values(${email}) on conflict do nothing`;
  return {success:'You’re on the list. Your subscription has been saved.'};
}

export async function requestService(_:FormState,form:FormData):Promise<FormState> {
  const user=await getCurrentUser();
  if(!user) return {error:'Sign in before requesting a placement.'};
  const service=String(form.get('service')??'');
  const website=String(form.get('website')??'').trim();
  const note=String(form.get('note')??'').trim();
  if(!['premium','center-ad','sidebar-ad','newsletter','directories-starter','directories-pro','directories-premium','affiliate'].includes(service)) return {error:'Choose a valid service.'};
  if(!website || !url.safeParse(website).success || note.length>2000) return {error:'Enter a valid website and a note under 2,000 characters.'};
  await sql`insert into service_requests(user_id,service,website,note) values(${user.id},${service},${website},${note})`;
  revalidatePath('/dashboard/directory-submissions'); return {success:'Request saved. You can track it in your workspace. No payment has been taken.'};
}
