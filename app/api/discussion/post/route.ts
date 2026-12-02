import { NextRequest,NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth/session';
import { getDiscussionPost } from '@/lib/discussion-data';

export async function GET(request:NextRequest) {
  const id=request.nextUrl.searchParams.get('id');
  if(!z.uuid().safeParse(id).success)return NextResponse.json({error:'Invalid post.'},{status:400});
  const user=await getCurrentUser();
  const result=await getDiscussionPost(id!,user?.id ?? null);
  if(!result)return NextResponse.json({error:'Post unavailable.'},{status:404});
  const parent=result.post.parentId?await getDiscussionPost(result.post.parentId,user?.id ?? null):null;
  return NextResponse.json({...result,parent:parent?.post ?? null},{headers:{'Cache-Control':'private, no-store'}});
}
