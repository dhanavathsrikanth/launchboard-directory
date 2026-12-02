'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireAdmin } from '@/lib/admin-data';
import { sql } from '@/lib/db';

export async function markAdminNotificationsRead() {
  const user=await requireAdmin('/admin/notifications');
  await sql`update notifications set read=true where user_id=${user.id}::uuid and read=false`;
  revalidatePath('/admin','layout');
  revalidatePath('/dashboard/notifications');
  revalidatePath('/','layout');
}
export async function openAdminNotification(id:string) {
  const user=await requireAdmin('/admin/notifications');
  if(!z.uuid().safeParse(id).success)redirect('/admin/notifications');
  const rows=await sql`update notifications set read=true where id=${id}::uuid and user_id=${user.id}::uuid returning href`;
  revalidatePath('/admin','layout');
  revalidatePath('/','layout');
  const href=String(rows[0]?.href??'');
  redirect(href.startsWith('/')&&!href.startsWith('//')?href:'/admin/notifications');
}
