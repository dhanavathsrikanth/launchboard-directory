import { sql } from '@/lib/db';

type Publication = {
  id: string; productId: string; parentId: string | null; body: string;
  actorId: string; actorName: string; slug: string;
  attachments: {data:string;alt:string}[]; recipients: string[]; mentionedIds: string[];
};

export function discussionPublicationQueries({id,productId,parentId,body,actorId,actorName,slug,attachments,recipients,mentionedIds}: Publication) {
  // Serialize publication per account so concurrent requests cannot bypass the cooldown.
  return [
    sql`select pg_advisory_xact_lock(hashtextextended(${actorId},731))`,
    sql`insert into comments(id,product_id,user_id,author_name,body,parent_id)
      select ${id},${productId},${actorId},${actorName},${body},${parentId}::uuid
      where not exists(select 1 from comments where user_id=${actorId} and created_at>now()-interval '10 seconds') returning id`,
    sql`insert into comment_images(comment_id,data,alt,position)
      select ${id},x.data,x.alt,x.position from jsonb_to_recordset(${JSON.stringify(attachments.map((image,position)=>({...image,position})))}::jsonb) as x(data text,alt text,position int)
      where exists(select 1 from comments where id=${id})`,
    sql`insert into notifications(user_id,message,href)
      select recipient::uuid,case when recipient=any(${mentionedIds}::text[])
        then ${actorName+' mentioned you in a discussion.'}
        else ${actorName+(parentId?' replied in your discussion.':' posted in your product discussion.')} end,
        ${'/products/'+slug+'#post-'+id}
      from unnest(${recipients}::text[]) recipient
      where exists(select 1 from comments where id=${id})`,
  ];
}

export async function writeDiscussion(publication: Publication) {
  const results=await sql.transaction(discussionPublicationQueries(publication));
  return results[1].length === 1;
}
