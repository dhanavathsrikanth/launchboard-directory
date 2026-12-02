import { cookies } from 'next/headers';
import { NextRequest,NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { sql } from '@/lib/db';

export async function POST(request:NextRequest) {
  if (request.headers.get('origin')!==request.nextUrl.origin) return new Response(null,{status:403});
  const body=await request.json().catch(()=>null);
  const parsed=z.object({ids:z.array(z.uuid()).min(1).max(20)}).safeParse(body);
  if (!parsed.success) return new Response(null,{status:400});
  const jar=await cookies();
  const visitor=jar.get('lb_visitor')?.value ?? crypto.randomUUID();
  const hash=createHash('sha256').update(visitor).digest('hex');
  const rows=await sql`insert into comment_views(comment_id,visitor,day)
    select c.id,${hash},to_char(now() at time zone 'UTC','YYYY-MM-DD') from comments c join products p on p.id=c.product_id
    where p.status='approved' and c.id in(select value::uuid from jsonb_array_elements_text(${JSON.stringify(parsed.data.ids)}::jsonb))
    on conflict do nothing returning comment_id`;
  const response=NextResponse.json({recorded:rows.map(row=>String(row.comment_id))});
  if (!jar.has('lb_visitor')) response.cookies.set('lb_visitor',visitor,{httpOnly:true,sameSite:'lax',secure:request.nextUrl.protocol==='https:',maxAge:2592000,path:'/'});
  return response;
}
