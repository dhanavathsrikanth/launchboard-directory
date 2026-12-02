import { sql } from './db';
import { mentionedHandles, type DiscussionPerson } from './discussion-mentions';
import { resolveDiscussionPeople } from './discussion-people';
import type { DiscussionData, DiscussionPost } from './discussion-input';

function post(row: Record<string, unknown>, people: DiscussionPerson[] = []): DiscussionPost {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    author: String(row.author_name),
    body: String(row.body),
    parentId: row.parent_id ? String(row.parent_id) : null,
    createdAt: new Date(String(row.created_at)).toISOString(),
    likes: Number(row.likes),
    liked: Boolean(row.liked),
    views: Number(row.views),
    replies: Number(row.replies),
    images: (row.images ?? []) as DiscussionPost['images'],
    authorHandle: row.author_handle ? String(row.author_handle) : null,
    mentions: people.filter(person => mentionedHandles(String(row.body)).includes(person.username)),
    isMaker: Boolean(row.is_maker),
  };
}

async function hydratePosts(rows: Record<string, unknown>[]) {
  const handles = [...new Set(rows.flatMap(row => mentionedHandles(String(row.body))))];
  const people = (await resolveDiscussionPeople(handles)).map(({ username, name }) => ({ username, name }));
  return rows.map(row => post(row, people));
}

export async function discussionReplies(productId: string, parentId: string, userId: string | null, offset = 0) {
  const rows = await sql`select c.*,
    (c.user_id = p.maker_id) as is_maker,
    (select mp.username from maker_profiles mp where mp.user_id=c.user_id
      and exists(select 1 from products owned where owned.maker_id=mp.user_id and owned.status='approved')) as author_handle,
    (select count(*)::int from comment_likes l where l.comment_id=c.id) as likes,
    exists(select 1 from comment_likes l where l.comment_id=c.id and l.user_id=${userId}::uuid) as liked,
    (select count(*)::int from comment_views v where v.comment_id=c.id) as views,
    0 as replies,
    (select coalesce(jsonb_agg(jsonb_build_object('id',i.id,'alt',i.alt) order by i.position,i.id),'[]'::jsonb) from comment_images i where i.comment_id=c.id) as images
    from comments c join products p on p.id=c.product_id and p.status='approved'
    where c.product_id=${productId} and c.parent_id=${parentId} order by c.created_at,c.id limit 51 offset ${offset}`;
  return { posts: await hydratePosts(rows.slice(0, 50)), hasMore: rows.length > 50, nextOffset: offset + Math.min(50, rows.length) };
}

export async function getDiscussion(
  productId: string,
  userId: string | null,
  offset = 0,
  order: 'latest' | 'top' | 'maker' = 'latest'
): Promise<DiscussionData> {
  const [rows, counts] = await Promise.all([
    sql`select c.*,
    (c.user_id = p.maker_id) as is_maker,
    (select mp.username from maker_profiles mp where mp.user_id=c.user_id
      and exists(select 1 from products owned where owned.maker_id=mp.user_id and owned.status='approved')) as author_handle,
      (select count(*)::int from comment_likes l where l.comment_id=c.id) as likes,
      exists(select 1 from comment_likes l where l.comment_id=c.id and l.user_id=${userId}::uuid) as liked,
      (select count(*)::int from comment_views v where v.comment_id=c.id) as views,
      (select count(*)::int from comments r where r.parent_id=c.id) as replies,
      (select coalesce(jsonb_agg(jsonb_build_object('id',i.id,'alt',i.alt) order by i.position,i.id),'[]'::jsonb) from comment_images i where i.comment_id=c.id) as images
      from comments c join products p on p.id=c.product_id and p.status='approved'
      where c.product_id=${productId} and c.parent_id is null
        and (
          ${order} != 'maker' or (
            c.user_id = p.maker_id or exists (select 1 from comments sub where sub.parent_id = c.id and sub.user_id = p.maker_id)
          )
        )
      order by 
        case when ${order}='top' then (select count(*) from comment_likes l where l.comment_id=c.id) else 0 end desc,
        c.created_at desc, c.id desc 
      limit 11 offset ${offset}`,
    sql`select count(*) filter(where c.parent_id is null)::int as posts,
      count(*) filter(where c.parent_id is not null)::int as replies,count(distinct c.user_id)::int as participants,
      (select count(*)::int from comment_likes l join comments t on t.id=l.comment_id where t.product_id=${productId}) as likes,
      (select count(*)::int from comment_views v join comments t on t.id=v.comment_id where t.product_id=${productId}) as views
      from comments c join products p on p.id=c.product_id and p.status='approved' where c.product_id=${productId}`,
  ]);
  const summary = counts[0];
  return {
    posts: await hydratePosts(rows.slice(0, 10)),
    replies: [],
    hasMore: rows.length > 10,
    totals: {
      posts: Number(summary.posts),
      replies: Number(summary.replies),
      participants: Number(summary.participants),
      likes: Number(summary.likes),
      views: Number(summary.views),
    },
  };
}

export async function getDiscussionPost(
  id: string,
  userId: string | null
): Promise<{ post: DiscussionPost; parent: DiscussionPost | null; productId: string } | null> {
  const rows = await sql`select c.*,
    (c.user_id = p.maker_id) as is_maker,
    (select mp.username from maker_profiles mp where mp.user_id=c.user_id
      and exists(select 1 from products owned where owned.maker_id=mp.user_id and owned.status='approved')) as author_handle,
    (select count(*)::int from comment_likes l where l.comment_id=c.id) as likes,
    exists(select 1 from comment_likes l where l.comment_id=c.id and l.user_id=${userId}::uuid) as liked,
    (select count(*)::int from comment_views v where v.comment_id=c.id) as views,
    (select count(*)::int from comments r where r.parent_id=c.id) as replies,
    (select coalesce(jsonb_agg(jsonb_build_object('id',i.id,'alt',i.alt) order by i.position,i.id),'[]'::jsonb) from comment_images i where i.comment_id=c.id) as images
    from comments c join products p on p.id=c.product_id and p.status='approved'
    where c.id=${id}`;
  if (!rows[0]) return null;
  const parent = rows[0].parent_id ? (await getDiscussionPost(String(rows[0].parent_id), userId))?.post ?? null : null;
  const postItem = (await hydratePosts(rows))[0];
  return { post: postItem, parent, productId: String(rows[0].product_id) };
}
