import { sql } from '@/lib/db';
import type { DiscussionPerson } from './discussion-mentions';

type PublicPerson = DiscussionPerson & { userId: string };
function person(row: Record<string, unknown>): PublicPerson {
  return { userId: String(row.user_id), username: String(row.username), name: String(row.name || row.username) };
}

// Only profiles already visible in the public maker directory are discoverable.
export async function resolveDiscussionPeople(handles: string[]): Promise<PublicPerson[]> {
  if (!handles.length) return [];
  const rows = await sql`select mp.user_id,mp.username,
    nullif(trim(concat_ws(' ',mp.data->>'firstName',mp.data->>'lastName')),'') as name
    from maker_profiles mp where mp.username=any(${handles}::text[])
    and exists(select 1 from products p where p.maker_id=mp.user_id and p.status='approved')`;
  return rows.map(person);
}

export async function searchDiscussionPeople(productId: string, query: string): Promise<DiscussionPerson[]> {
  const rows = await sql`select mp.username,
    nullif(trim(concat_ws(' ',mp.data->>'firstName',mp.data->>'lastName')),'') as name
    from maker_profiles mp where mp.username is not null
    and (mp.username like ${query+'%'} or lower(concat_ws(' ',mp.data->>'firstName',mp.data->>'lastName')) like ${query+'%'})
    and exists(select 1 from products p where p.maker_id=mp.user_id and p.status='approved')
    order by exists(select 1 from products p where p.id=${productId} and p.maker_id=mp.user_id) desc,
      exists(select 1 from comments c where c.product_id=${productId} and c.user_id=mp.user_id) desc,mp.username limit 8`;
  return rows.map(row => ({ username: String(row.username), name: String(row.name || row.username) }));
}
