import { cookies } from 'next/headers';
import { sql } from '@/lib/db';
import { NextRequest,NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
export async function POST(request:NextRequest){
 if(request.headers.get('origin')!==request.nextUrl.origin) return new Response(null,{status:403});
 const body=await request.json().catch(()=>null); if(!body||typeof body.slug!=='string'||body.slug.length>200||!['view','click'].includes(body.kind)) return new Response(null,{status:400});
 const jar=await cookies(); const visitor=jar.get('lb_visitor')?.value??crypto.randomUUID();
 const hash=createHash('sha256').update(visitor).digest('hex');
 await sql`insert into product_events(product_id,kind,day,visitor) select id,${body.kind},to_char(now() at time zone 'UTC','YYYY-MM-DD'),${hash} from products where slug=${body.slug} and status='approved' on conflict do nothing`;
 const response=NextResponse.json({ok:true}); if(!jar.has('lb_visitor')) response.cookies.set('lb_visitor',visitor,{httpOnly:true,sameSite:'lax',secure:request.nextUrl.protocol==='https:',maxAge:2592000,path:'/'}); return response;
}
