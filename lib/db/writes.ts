import { sql } from './index';
import type { PricingType } from '@/lib/site';
import { SITE } from '@/lib/site';
import { moderationInput, type ModerationDecision } from '@/lib/moderation';
import { reviewMessage, reviewEmail } from '@/lib/review-messages';
import { submissionAlerts } from './submission-alerts';
import { launchCapacityLock, launchCapacityCandidates, FREE_LAUNCHES_PER_WEEK } from './launch-capacity';
import {verifyLaunchBadge} from '../launch-badge';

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
      and exists(select 1 from launches l join products p on p.id=l.product_id where l.id=${launchId} and p.status='approved'
        and (l.year,l.week)<=(extract(isoyear from now() at time zone 'UTC')::int,extract(week from now() at time zone 'UTC')::int))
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
      and (year,week)<=(extract(isoyear from now() at time zone 'UTC')::int,extract(week from now() at time zone 'UTC')::int)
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

  if (input.status !== 'draft') statements.push(submissionAlerts(id, input.makerId));
  await sql.transaction(statements);
  return id;
}

/* -------------------------------------------------------------------------- */
/* Admin                                                                       */
/* -------------------------------------------------------------------------- */

export async function approveProduct(productId: string) {
  // Legacy callers use the same guarded approval and capacity rules.
  return reviewSubmission(productId,'approve','', '00000000-0000-0000-0000-000000000000');
}

export async function rejectProduct(productId: string) {
  await sql`update products set status = 'rejected', updated_at = now() where id = ${productId}`;
}

/** One guarded transition commits the decision, launch, feedback and notification together. */
export async function reviewSubmission(productId: string, decision: ModerationDecision, reason: string, reviewerId: string, expectedRevision?:string): Promise<boolean> {
  moderationInput.parse({productId,decision,reason});
  if(decision==='approve')await verifyLaunchBadge(productId,true);
  const details=await sql`select data->>'launchWeek' as requested from product_details where product_id=${productId}::uuid`;
  const results=await sql.transaction([launchCapacityLock(),reviewSubmissionStatement(productId,decision,reason,reviewerId,details[0]?.requested,expectedRevision)],{isolationLevel:'ReadCommitted'});
  return results[1].length===1;
}

/** Shared by approval and rollback-only integration tests; callers must lock capacity first. */
export function reviewSubmissionStatement(productId:string,decision:ModerationDecision,reason:string,reviewerId:string,requested:unknown,expectedRevision?:string){
  const validated = moderationInput.parse({productId, decision, reason});
  reason = validated.reason;
  const candidates=launchCapacityCandidates(requested);
  const status = decision === 'approve' ? 'approved' : decision === 'request_changes' ? 'changes_requested' : 'rejected';
  const record = JSON.stringify({ moderation: { decision, reason, reviewerId, reviewedAt: new Date().toISOString() } });
  const messageSuffix = reviewMessage('', decision, reason);
  const statusUrl = `${SITE.url}/dashboard/products/${productId}/status`;
  const email = reviewEmail('', decision, reason, statusUrl);
  return sql`
    with capacity as materialized (
      select w.year,w.week from jsonb_to_recordset(${candidates}::jsonb) as w(year int,week int)
      where exists(select 1 from launches where product_id=${productId}::uuid and premium)
      or (select count(*) from launches l join products p on p.id=l.product_id
          where l.year=w.year and l.week=w.week and not l.premium and p.status='approved')<${FREE_LAUNCHES_PER_WEEK}
      order by w.year,w.week limit 1
    ), target as materialized (
      select p.id,p.status,d.data->'pendingRevision' as revision from products p join product_details d on d.product_id=p.id
      where p.id=${productId}::uuid and coalesce(d.data->>'launchWeek','')=${String(requested??'')} and (${expectedRevision??null}::text is null or d.data->'pendingRevision'->>'updatedAt'=${expectedRevision??null}::text) and (p.status='pending' or (p.status='approved' and d.data->'pendingRevision'->>'status'='pending'))
      and (${decision}!='approve' or p.status='approved' or exists(select 1 from capacity))
      and (${decision}!='approve' or d.data->>'submissionFlow' is distinct from 'scrolllaunch-v1'
        or exists(select 1 from launches where product_id=p.id and premium)
        or (d.data->>'badgeValid'='true' and d.data->>'badgeWebsite'=case when p.status='approved' then d.data->'pendingRevision'->>'website' else p.website end))
      for update of p,d
    ), changed as (
      update products p set
        status=case when t.status='approved' then 'approved'::product_status else ${status}::product_status end,
        name=case when t.status='approved' and ${decision}='approve' then t.revision->>'name' else p.name end,
        tagline=case when t.status='approved' and ${decision}='approve' then t.revision->>'tagline' else p.tagline end,
        description=case when t.status='approved' and ${decision}='approve' then t.revision->>'description' else p.description end,
        website=case when t.status='approved' and ${decision}='approve' then t.revision->>'website' else p.website end,
        logo_url=case when t.status='approved' and ${decision}='approve' then nullif(t.revision->>'logoUrl','') else p.logo_url end,
        pricing_type=case when t.status='approved' and ${decision}='approve' then (t.revision->>'pricingType')::pricing_type else p.pricing_type end,
        updated_at=case when t.status='pending' or ${decision}='approve' then now() else p.updated_at end
      from target t where p.id=t.id returning p.id,p.maker_id,p.name,p.slug,t.status as previous_status,t.revision
    ), removed_categories as (
      delete from product_categories where product_id in(select id from changed where previous_status='approved' and ${decision}='approve' and revision ? 'categoryIds') returning product_id
    ), revision_categories as (
      insert into product_categories(product_id,category_id)
      select c.id,value::uuid from changed c cross join lateral jsonb_array_elements_text(c.revision->'categoryIds') value
      where c.previous_status='approved' and ${decision}='approve' and (select count(*) from removed_categories)>=0
      on conflict do nothing returning product_id    ), launched as (
      insert into launches(product_id,year,week,premium)
      select c.id,w.year,w.week,exists(select 1 from launches where product_id=c.id and premium)
      from changed c cross join capacity w where ${decision}='approve' and previous_status='pending'
      on conflict(product_id,year,week) do nothing returning id
    ), feedback as (
      insert into product_details(product_id,data)
      select c.id,case when c.previous_status='approved' then
        case when ${decision}='approve' then (coalesce(c.revision->'extra','{}'::jsonb) || ${record}::jsonb || jsonb_build_object('pendingRevision',null))
        else jsonb_build_object('pendingRevision',c.revision || jsonb_build_object('status',${status}::text,'moderation',${record}::jsonb->'moderation')) end
        else ${record}::jsonb || case when ${decision}='approve' then
          (select jsonb_build_object('launchWeek',w.year::text||'-W'||lpad(w.week::text,2,'0')) from capacity w)
          else '{}'::jsonb end end from changed c
      on conflict(product_id) do update set data=product_details.data || excluded.data returning product_id
    ), notified as (
      insert into notifications(user_id,message,href)
      select maker_id, name || ${messageSuffix} || case when ${decision}='approve' and previous_status='pending' then
        ' Launch board: '||(select year::text||'-W'||lpad(week::text,2,'0') from capacity)||'.' else '' end || case when previous_status='approved' and ${decision}!='approve' then ' Your previously approved listing remains live.' else '' end,
        '/dashboard/products/' || id::text || '/status' from changed where maker_id is not null returning id
    ), emailed as (
      insert into email_outbox(recipient,subject,body)
      select u.email,regexp_replace(c.name,E'[\\r\\n]+',' ','g') || ${email.subject},c.name || ${email.text} || case when ${decision}='approve' and c.previous_status='pending' then
        E'\n\nConfirmed launch board: '||(select year::text||'-W'||lpad(week::text,2,'0') from capacity)||'. Community activity opens Monday at 00:00 UTC of that week.' else '' end || case when c.previous_status='approved' then E'\n\nThis decision concerns your proposed update. Your previously approved listing remains live.' else '' end || case when ${decision}='approve' then E'\n\nView your live listing: ' || ${SITE.url + '/products/'} || c.slug else '' end
      from changed c join neon_auth."user" u on u.id::text=c.maker_id::text returning id
    ) select id from changed`;
}

/* -------------------------------------------------------------------------- */
/* Maker edits                                                                 */
/* -------------------------------------------------------------------------- */

export async function updateOwnProduct(
  productId: string,
  makerId: string,
  input: { name: string; tagline: string; description: string; website: string; logoUrl: string; pricingType: PricingType; categoryIds?: string[]; extra?: Record<string,unknown>; status?: 'draft'|'pending' },
): Promise<boolean> {
  const revision = JSON.stringify({...input, status:input.status??'pending', updatedAt:new Date().toISOString()});
  const statements=[
    sql`select id from products where id=${productId}::uuid and maker_id=${makerId}::uuid for update`,
    sql`insert into product_details(product_id,data)
      select id,jsonb_build_object('pendingRevision',jsonb_set(${revision}::jsonb,'{extra}',coalesce(${revision}::jsonb->'extra','{}'::jsonb)-'launchWeek')) from products
      where id=${productId}::uuid and maker_id=${makerId}::uuid and status='approved'
      on conflict(product_id) do update set data=product_details.data || excluded.data`,
    sql`update products set name=${input.name},tagline=${input.tagline},description=${input.description},website=${input.website},
      logo_url=${input.logoUrl||null},pricing_type=${input.pricingType},status=coalesce(${input.status??null}::product_status,status),updated_at=now()
      where id=${productId}::uuid and maker_id=${makerId}::uuid and status!='approved' returning id`,
  ];
  if(input.extra) statements.push(sql`insert into product_details(product_id,data) select id,${JSON.stringify(input.extra)}::jsonb from products where id=${productId}::uuid and maker_id=${makerId}::uuid and status!='approved' on conflict(product_id) do update set data=product_details.data || excluded.data`);
  if(input.categoryIds) statements.push(
    sql`delete from product_categories where product_id=${productId}::uuid and exists(select 1 from products where id=${productId}::uuid and maker_id=${makerId}::uuid and status!='approved')`,
    sql`insert into product_categories(product_id,category_id) select p.id,unnest(${input.categoryIds}::uuid[]) from products p where p.id=${productId}::uuid and p.maker_id=${makerId}::uuid and p.status!='approved' on conflict do nothing`,
  );
  if(input.status==='pending') statements.push(submissionAlerts(productId,makerId));
  const results=await sql.transaction(statements);
  return results[0].length>0;
}

export async function deleteOwnProduct(productId: string, makerId: string): Promise<boolean> {
  const rows = await sql`
    delete from products where id = ${productId} and maker_id = ${makerId} returning id
  `;
  return rows.length > 0;
}
