import { z } from 'zod';
import { sql } from '@/lib/db';

export async function GET(_:Request,{params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  if (!z.uuid().safeParse(id).success) return new Response(null,{status:404});
  const rows=await sql`select i.data from comment_images i join comments c on c.id=i.comment_id join products p on p.id=c.product_id where i.id=${id} and p.status='approved'`;
  const match=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(rows[0]?.data ?? ''));
  if (!match) return new Response(null,{status:404});
  return new Response(Buffer.from(match[2],'base64'),{headers:{'Content-Type':`image/${match[1]}`,'Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"}});
}
