'use server';

import { z } from 'zod';
import { sql } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { recordEngagement } from '@/lib/directory-data';
import { discussionInput } from '@/lib/discussion-input';
import sharp from 'sharp';
import { writeDiscussion } from '@/lib/discussion-write';
import { mentionedHandles, discussionRecipients } from '@/lib/discussion-mentions';
import { resolveDiscussionPeople } from '@/lib/discussion-people';
import { productLaunchIsOpen } from '@/lib/db/launch-capacity';
import { SITE } from '@/lib/site';
import { enqueueMakerEmail, enqueueMakerEvent, scheduleWebhookDispatch } from '@/lib/webhook-outbox';

export async function publishDiscussion(form: FormData): Promise<{error?:string; id?:string}> {
  const user = await getCurrentUser();
  if (!user) return {error:'Sign in to post in this discussion.'};
  let images: unknown;
  try { images=JSON.parse(String(form.get('images') ?? '[]')); } catch { return {error:'Choose your images again.'}; }
  const parsed=discussionInput.safeParse({productId:form.get('productId'),parentId:form.get('parentId') || null,replyToId:form.get('replyToId') || null,body:form.get('body') ?? '',images});
  if (!parsed.success) return {error:parsed.error.issues[0].message};
  const { productId,parentId,body,images:attachments }=parsed.data;
  if(!await productLaunchIsOpen(productId))return {error:'Discussion opens when the product’s launch week starts, Monday at 00:00 UTC.'};
  try {
    for (const image of attachments) {
      const buffer=Buffer.from(image.data.split(',')[1],'base64');
      const clean=await sharp(buffer,{limitInputPixels:40_000_000}).rotate().resize(1600,1600,{fit:'inside',withoutEnlargement:true}).webp({quality:80}).toBuffer();
      image.data='data:image/webp;base64,'+clean.toString('base64');
      if (image.data.length>150000) return {error:'This image is too detailed. Try a smaller image.'};
    }
  } catch { return {error:'An attachment could not be read. Choose a PNG, JPEG or WebP image.'}; }
  const products=await sql`select name,slug,maker_id from products where id=${productId} and status='approved'`;
  if (!products[0]) return {error:'This product is not open for discussion.'};
  const parents=parentId ? await sql`select user_id from comments where id=${parentId} and product_id=${productId} and parent_id is null` : [];
  if (parentId && !parents.length) return {error:'This conversation is unavailable. Refresh the page and try again.'};
  const replyTargets=parsed.data.replyToId ? await sql`select user_id from comments where id=${parsed.data.replyToId}
    and product_id=${productId} and (id=${parentId}::uuid or parent_id=${parentId}::uuid)` : [];
  if(parsed.data.replyToId && !replyTargets.length)return {error:'This reply target is unavailable. Refresh the conversation.'};
  const mentioned = await resolveDiscussionPeople(mentionedHandles(body));
  const recipients = discussionRecipients(user.id,[products[0].maker_id,parents[0]?.user_id,replyTargets[0]?.user_id,...mentioned.map(person=>person.userId)]);
  const id=crypto.randomUUID();
  const written=await writeDiscussion({id,productId,parentId,body,actorId:user.id,actorName:user.name,
    slug:String(products[0].slug),attachments,recipients,mentionedIds:mentioned.map(person=>person.userId)});
  if(!written)return {error:'Wait 10 seconds between posts, then try again.'};
  if (products[0].maker_id && String(products[0].maker_id) !== user.id) {
    const makerId = String(products[0].maker_id);
    const productName = String(products[0].name);
    const postPath = `/products/${products[0].slug}#post-${id}`;
    const excerpt = body.trim().slice(0, 180) || 'Posted an image attachment.';
    await Promise.all([
      enqueueMakerEmail({
        userId: makerId,
        prefKey: 'updates',
        subject: `New discussion on ${productName}`,
        body: `${user.name} posted in ${productName}:\n\n"${excerpt}"\n\nReply: ${SITE.url}${postPath}`,
      }),
      enqueueMakerEvent({
        userId: makerId,
        event: 'comment.created',
        payload: { productId, productName, authorName: user.name, excerpt, url: postPath },
      }),
    ]);
    scheduleWebhookDispatch();
  }
  // The post is already committed; a streak update must not report it as failed.
  await recordEngagement(user.id).catch(()=>{});
  // Product pages are dynamic; the composer refreshes the discussion data only.
  return {id};
}

export async function setDiscussionLike(commentId: string, liked: boolean): Promise<{error?:string; likes?:number; liked?:boolean}> {
  const user=await getCurrentUser();
  if (!user) return {error:'Sign in to like this post.'};
  if (!z.uuid().safeParse(commentId).success || typeof liked!=='boolean') return {error:'Invalid post.'};
  const rows=await sql`select p.slug from comments c join products p on p.id=c.product_id where c.id=${commentId} and p.status='approved'`;
  if (!rows[0]) return {error:'This post is unavailable.'};
  if (liked) await sql`insert into comment_likes(comment_id,user_id) values(${commentId},${user.id}) on conflict do nothing`;
  else await sql`delete from comment_likes where comment_id=${commentId} and user_id=${user.id}`;
  const count=await sql`select count(*)::int as likes from comment_likes where comment_id=${commentId}`;
  return {liked,likes:Number(count[0].likes)};
}
