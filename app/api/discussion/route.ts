import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { sql } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { getDiscussion, discussionReplies } from '@/lib/discussion-data';

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const productId = query.get('productId');
  const parentId = query.get('parentId');
  const offset = Number(query.get('offset') ?? 0);
  const rawOrder = query.get('order');
  const order: 'latest' | 'top' | 'maker' = rawOrder === 'top' ? 'top' : rawOrder === 'maker' ? 'maker' : 'latest';

  if (!z.uuid().safeParse(productId).success || (parentId && !z.uuid().safeParse(parentId).success) || !Number.isInteger(offset) || offset < 0 || offset > 10000) {
    return NextResponse.json({ error: 'Invalid discussion.' }, { status: 400 });
  }

  const products = await sql`select id from products where id=${productId} and status='approved'`;
  if (!products[0]) return NextResponse.json({ error: 'Discussion unavailable.' }, { status: 404 });

  const user = await getCurrentUser();
  const data = parentId
    ? await discussionReplies(productId!, parentId, user?.id ?? null, offset)
    : await getDiscussion(productId!, user?.id ?? null, offset, order);

  return NextResponse.json(data, { headers: { 'Cache-Control': 'private, no-store' } });
}
