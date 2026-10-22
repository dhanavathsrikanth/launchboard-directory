import { sql } from './index';
import { isoWeek } from '@/lib/weeks';
import type { PricingType } from '@/lib/site';

/* -------------------------------------------------------------------------- */
/* Voting                                                                      */
/* -------------------------------------------------------------------------- */

export type VoteResult = { voted: boolean; upvotes: number };

/**
 * Toggle one user's vote on one launch in a single statement.
 *
 * Postgres runs every data-modifying CTE against the same snapshot, so the
 * insert is guarded by `not exists (select 1 from del)` rather than by the
 * state of the table. The unique index makes a double insert harmless.
 */
export async function castVote(launchId: string, userId: string): Promise<VoteResult> {
  const rows = await sql`
    with del as (
      delete from votes
      where launch_id = ${launchId} and user_id = ${userId}
      returning 1
    ),
    ins as (
      insert into votes (launch_id, user_id)
      select ${launchId}::uuid, ${userId}::uuid
      where not exists (select 1 from del)
      and exists(select 1 from launches l join products p on p.id=l.product_id where l.id=${launchId} and p.status='approved')
      on conflict do nothing
      returning 1
    ),
    base as (
      select
        seed_upvotes,
        -- Snapshot count taken before this statement, so it still includes the
        -- row removed by del; the arithmetic below reconciles it.
        (select count(*)::int from votes where launch_id = ${launchId}) as existing
      from launches
      where id = ${launchId}
    )
    select
      (select count(*)::int from ins) as added,
      (
        base.seed_upvotes
        + base.existing
        - (select count(*)::int from del)
        + (select count(*)::int from ins)
      ) as upvotes
    from base
  `;

  const row = rows[0] as { added: number; upvotes: number } | undefined;
  if (!row) throw new Error('Launch not found');
  return { voted: row.added > 0, upvotes: row.upvotes };
}

/* -------------------------------------------------------------------------- */
/* Reviews                                                                     */
/* -------------------------------------------------------------------------- */

export async function upsertReview(input: {
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  body: string;
}) {
  await sql`
    insert into reviews (product_id, user_id, author_name, rating, body)
    values (${input.productId}, ${input.userId}, ${input.authorName}, ${input.rating}, ${input.body})
    on conflict (product_id, user_id) do update
      set rating = excluded.rating,
          body = excluded.body,
          author_name = excluded.author_name,
          status = 'visible'
  `;
}

export async function deleteReview(reviewId: string, userId: string) {
  await sql`delete from reviews where id = ${reviewId} and user_id = ${userId}`;
}

/* -------------------------------------------------------------------------- */
/* Submissions                                                                 */
/* -------------------------------------------------------------------------- */

export type SubmitInput = {
  status?: 'draft' | 'pending';
  extra?: Record<string, unknown>;
  name: string;
  tagline: string;
  description: string;
  website: string;
  logoUrl: string;
  pricingType: PricingType;
  categoryIds: string[];
  makerId: string;
  makerName: string;
};

/** Pick a free slug, suffixing -2, -3 … when the name is already taken. */
export async function uniqueSlug(base: string): Promise<string> {
  const rows = await sql`select slug from products where slug like ${`${base}%`}`;
  const taken = new Set(rows.map((r) => (r as { slug: string }).slug));
  if (!taken.has(base)) return base;
  for (let i = 2; i < 500; i++) {
    const candidate = `${base}-${i}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${base}-${Date.now()}`;
}

/**
 * Create a pending product. It stays off the board until an admin approves it,
 * which is what creates the launch row.
 */
export async function createSubmission(input: SubmitInput): Promise<string> {
  const id = crypto.randomUUID();
  const slug = await uniqueSlug(input.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'product');

  const statements = [
    sql`
      insert into products
        (id, slug, name, tagline, description, website, logo_url, pricing_type, status, maker_id, maker_name)
      values
        (${id}, ${slug}, ${input.name}, ${input.tagline}, ${input.description}, ${input.website},
         ${input.logoUrl || null}, ${input.pricingType}, ${input.status??'pending'}, ${input.makerId}, ${input.makerName})
    `,
  ];
  statements.push(sql`insert into product_details(product_id,data) values(${id},${JSON.stringify(input.extra??{})}::jsonb)`);

  if (input.categoryIds.length > 0) {
    statements.push(sql`
      insert into product_categories (product_id, category_id)
      select ${id}::uuid, unnest(${input.categoryIds}::uuid[])
      on conflict do nothing
    `);
  }

  await sql.transaction(statements);
  return slug;
}

/* -------------------------------------------------------------------------- */
/* Admin                                                                       */
/* -------------------------------------------------------------------------- */

export async function approveProduct(productId: string) {
  const { year, week } = isoWeek(new Date());
  await sql.transaction([
    sql`update products set status = 'approved', updated_at = now() where id = ${productId}`,
    sql`
      insert into launches (product_id, year, week)
      values (${productId}::uuid, ${year}, ${week})
      on conflict (product_id, year, week) do nothing
    `,
  ]);
}

export async function rejectProduct(productId: string) {
  await sql`update products set status = 'rejected', updated_at = now() where id = ${productId}`;
}

/* -------------------------------------------------------------------------- */
/* Maker edits                                                                 */
/* -------------------------------------------------------------------------- */

export async function updateOwnProduct(
  productId: string,
  makerId: string,
  input: { name: string; tagline: string; description: string; website: string; logoUrl: string; pricingType: PricingType; categoryIds?: string[]; extra?: Record<string,unknown>; status?: 'draft'|'pending' },
): Promise<boolean> {
  const statements=[sql`
    update products
    set name = ${input.name},
        tagline = ${input.tagline},
        description = ${input.description},
        website = ${input.website},
        logo_url = ${input.logoUrl || null},
        pricing_type = ${input.pricingType},
        status = coalesce(${input.status??null}::product_status,status),
        updated_at = now()
    where id = ${productId} and maker_id = ${makerId}
    returning id
  `];
  if(input.extra) statements.push(sql`insert into product_details(product_id,data) select ${productId}::uuid,${JSON.stringify(input.extra)}::jsonb where exists(select 1 from products where id=${productId} and maker_id=${makerId}) on conflict(product_id) do update set data=excluded.data`);
  if(input.categoryIds) statements.push(
    sql`delete from product_categories where product_id=${productId} and exists(select 1 from products where id=${productId} and maker_id=${makerId})`,
    sql`insert into product_categories(product_id,category_id) select ${productId}::uuid,unnest(${input.categoryIds}::uuid[]) where exists(select 1 from products where id=${productId} and maker_id=${makerId}) on conflict do nothing`,
  );
  const results=await sql.transaction(statements);
  return results[0].length > 0;
}

export async function deleteOwnProduct(productId: string, makerId: string): Promise<boolean> {
  const rows = await sql`
    delete from products where id = ${productId} and maker_id = ${makerId} returning id
  `;
  return rows.length > 0;
}
