import { sql } from './db';
import { isWeekClosed } from './weeks';
import { enqueueMakerEvent, scheduleWebhookDispatch } from './webhook-outbox';

export { isWeekClosed };

const MISSING_COL = new Set(['42703', '42P01']);

export async function ensureWeekFinalized(year: number, week: number): Promise<boolean> {
  if (!isWeekClosed(year, week)) return false;
  try {
    const check = await sql`
      select exists(
        select 1
        from launches l
        join products p on p.id = l.product_id
        where l.year = ${year}
          and l.week = ${week}
          and p.status = 'approved'
          and l.final_rank is null
      ) as pending
    `;
    if (!check[0]?.pending) return false;

    const updated = await sql`
      with ranked as (
        select
          l.id,
          (l.seed_upvotes + (select count(*)::int from votes v where v.launch_id = l.id)) as total_upvotes,
          row_number() over (
            order by
              l.premium desc,
              l.seed_upvotes + (select count(*) from votes v where v.launch_id = l.id) desc,
              p.name asc
          )::int as pos
        from launches l
        join products p on p.id = l.product_id
        where l.year = ${year} and l.week = ${week} and p.status = 'approved'
      )
      update launches l
      set
        final_rank = ranked.pos,
        final_upvotes = ranked.total_upvotes,
        finalized_at = now()
      from ranked
      where l.id = ranked.id and l.final_rank is null
      returning l.product_id, l.final_rank, l.final_upvotes
    `;

    if (updated.length) {
      await sql`
        insert into notifications (user_id, message, href)
        select
          p.maker_id,
          'Week ' || ${week}::text || ' finalized: ' || p.name || ' finished #' || l.final_rank::text || '! Open your Launch Kit.',
          '/dashboard/products/' || p.id::text || '/status'
        from launches l
        join products p on p.id = l.product_id
        where l.year = ${year}
          and l.week = ${week}
          and p.status = 'approved'
          and p.maker_id is not null
          and l.final_rank <= 5
          and not exists (
            select 1 from notifications n
            where n.user_id = p.maker_id
              and n.href = '/dashboard/products/' || p.id::text || '/status'
              and n.message like 'Week ' || ${week}::text || ' finalized:%'
          )
      `;

      const finalizedMakers = await sql`
        select p.id::text as product_id, p.name as product_name, p.maker_id::text as maker_id, l.final_rank, l.final_upvotes
        from launches l
        join products p on p.id = l.product_id
        where l.year = ${year}
          and l.week = ${week}
          and p.status = 'approved'
          and p.maker_id is not null
          and l.final_rank <= 10
      `;
      for (const fm of finalizedMakers) {
        const pid = String(fm.product_id);
        await enqueueMakerEvent({
          userId: String(fm.maker_id),
          event: 'launch.rank_finalized',
          dedupKey: `launch.rank_finalized:${pid}:${year}-W${week}`,
          payload: {
            productId: pid,
            productName: String(fm.product_name),
            year,
            week,
            finalRank: Number(fm.final_rank),
            finalUpvotes: Number(fm.final_upvotes),
            url: `/dashboard/products/${pid}/status`,
          },
        });
      }
      if (finalizedMakers.length) scheduleWebhookDispatch();
    }

    return updated.length > 0;
  } catch (err) {
    const code = (err as { code?: string; cause?: { code?: string } })?.code ?? (err as { cause?: { code?: string } })?.cause?.code;
    if (!code || !MISSING_COL.has(code)) {
      console.error('ensureWeekFinalized error:', err);
    }
    return false;
  }
}
