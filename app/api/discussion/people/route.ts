import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth/session';
import { sql } from '@/lib/db';
import { searchDiscussionPeople } from '@/lib/discussion-people';

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Sign in to mention someone.' }, { status: 401 });
  const productId = request.nextUrl.searchParams.get('productId');
  const query = (request.nextUrl.searchParams.get('q') ?? '').trim().toLowerCase();
  if (!z.uuid().safeParse(productId).success || !/^[a-z0-9-]{0,40}$/.test(query)) {
    return NextResponse.json({ error: 'Enter a maker handle.' }, { status: 400 });
  }
  const products = await sql`select id from products where id=${productId} and status='approved'`;
  if (!products[0]) return NextResponse.json({ error: 'Discussion unavailable.' }, { status: 404 });
  return NextResponse.json({ people: await searchDiscussionPeople(productId!, query) }, { headers: { 'Cache-Control': 'private, no-store' } });
}
