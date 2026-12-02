import 'server-only';
import { sql } from './db';
import { SITE } from './site';
import { dateWindow } from './workspace-view';
import { getProductAgentAnalytics } from './agent-telemetry-db';
import { getSurfaceAnalytics } from './surface-analytics';
import { dispatchReviewEmails, emailConfigured } from './email-outbox';
import {
  currentDigestWeekKey,
  digestHeadline,
  formatMakerDigestEmail,
  type MakerDigestMetrics,
} from './maker-digest';
import { dispatchWebhooks, enqueueMakerEvent } from './webhook-outbox';

const MISSING_SCHEMA = new Set(['42P01', '42703']);
function isMissingSchema(err: unknown): boolean {
  const code =
    (err as { code?: string; cause?: { code?: string } })?.code ??
    (err as { cause?: { code?: string } })?.cause?.code;
  return Boolean(code && MISSING_SCHEMA.has(code));
}

export async function getMakerDigestMetrics(
  userId: string,
  makerName = '',
  weekKeyStr = currentDigestWeekKey(),
): Promise<MakerDigestMetrics> {
  const window = dateWindow(7);
  const sinceDay = window[0];
  const untilDay = window[window.length - 1];

  const [
    makerRows,
    trafficRows,
    surfaceData,
    agentData,
    readinessRows,
    communityRows,
    deliverableRows,
    rankRows,
  ] = await Promise.all([
    makerName
      ? Promise.resolve([{ name: makerName, approved: 0 }])
      : sql`
          select
            coalesce(nullif(u.name, ''), split_part(u.email, '@', 1)) as name
          from neon_auth."user" u
          where u.id = ${userId}::uuid
          limit 1
        `,
    sql`
      select
        count(distinct p.id) filter (where p.status = 'approved')::int as approved_products,
        count(*) filter (where e.kind = 'view' and e.day >= ${sinceDay})::int as views,
        count(*) filter (where e.kind = 'click' and e.day >= ${sinceDay})::int as clicks
      from products p
      left join product_events e on e.product_id = p.id
      where p.maker_id = ${userId}::uuid
    `,
    getSurfaceAnalytics(userId, 7),
    getProductAgentAnalytics(userId, 7),
    sql`
      select round(avg(a.total_score))::int as avg_score
      from product_readiness_audits a
      join products p on p.id = a.product_id
      where p.maker_id = ${userId}::uuid
        and p.status = 'approved'
    `.catch(() => []),
    sql`
      select
        (
          select count(*)::int
          from reviews r
          join products p on p.id = r.product_id
          where p.maker_id = ${userId}::uuid
            and r.status = 'visible'
            and r.created_at >= now() - interval '7 days'
        ) as reviews_7d,
        (
          select count(*)::int
          from comments c
          join products p on p.id = c.product_id
          where p.maker_id = ${userId}::uuid
            and c.created_at >= now() - interval '7 days'
        ) as comments_7d
    `,
    sql`
      select count(*)::int as live_links
      from directory_submissions ds
      where ds.user_id = ${userId}::uuid
        and ds.status = 'live'
        and coalesce(ds.verified_at, ds.updated_at) >= now() - interval '7 days'
    `.catch(() => []),
    sql`
      select p.name as product_name, l.final_rank, l.week, l.year
      from launches l
      join products p on p.id = l.product_id
      where p.maker_id = ${userId}::uuid
        and p.status = 'approved'
        and l.final_rank is not null
      order by l.year desc, l.week desc, l.final_rank asc
      limit 1
    `.catch(() => []),
  ]);

  const resolvedName = makerName || String(makerRows[0]?.name ?? 'Maker');
  const topSurface = [...surfaceData.bySurface].sort((a, b) => b.clicks - a.clicks)[0];
  const topQuery = agentData.topQueries[0]?.query ?? null;
  const rawScore = readinessRows[0]?.avg_score;
  const rankRow = rankRows[0];

  return {
    userId,
    makerName: resolvedName,
    weekKey: weekKeyStr,
    sinceDay,
    untilDay,
    approvedProducts: Number(trafficRows[0]?.approved_products ?? 0),
    views: Number(trafficRows[0]?.views ?? 0),
    clicks: Number(trafficRows[0]?.clicks ?? 0),
    topSurface: topSurface && topSurface.clicks > 0 ? topSurface.surface : null,
    topSurfaceClicks: topSurface ? topSurface.clicks : 0,
    liveAiRetrievals: agentData.totals.liveRetrievals,
    crawlers: agentData.totals.crawlers,
    mcpApiReads: agentData.totals.mcpApi,
    topAiQuery: topQuery,
    avgReadinessScore: rawScore !== null && rawScore !== undefined ? Number(rawScore) : null,
    newReviews: Number(communityRows[0]?.reviews_7d ?? 0),
    newComments: Number(communityRows[0]?.comments_7d ?? 0),
    newLiveLinks: Number(deliverableRows[0]?.live_links ?? 0),
    bestRank: rankRow
      ? {
          productName: String(rankRow.product_name),
          rank: Number(rankRow.final_rank),
          week: Number(rankRow.week),
          year: Number(rankRow.year),
        }
      : null,
  };
}

export async function enqueueWeeklyMakerDigests(options?: {
  now?: Date;
  limit?: number;
}): Promise<{
  weekKey: string;
  processed: number;
  emailsQueued: number;
  webhooksQueued: number;
  emailDispatch: { configured: boolean; sent: number; failed: number };
  webhookDispatch: { sent: number; failed: number };
}> {
  const now = options?.now ?? new Date();
  const limit = Math.min(Math.max(1, options?.limit ?? 200), 500);
  const weekKeyStr = currentDigestWeekKey(now);

  try {
    const makers = await sql`
      select distinct
        u.id::text as user_id,
        lower(u.email) as email,
        coalesce(nullif(u.name, ''), split_part(u.email, '@', 1)) as maker_name,
        coalesce((mp.preferences ->> 'digest')::boolean, true) as email_digest_enabled,
        exists (
          select 1 from maker_webhooks w
          where w.user_id = u.id and w.enabled = true and w.events ? 'digest.weekly'
        ) as has_digest_webhook
      from products p
      join neon_auth."user" u on u.id = p.maker_id
      left join maker_profiles mp on mp.user_id = u.id
      where p.status = 'approved'
        and not exists (
          select 1 from maker_digest_log d
          where d.user_id = u.id and d.week_key = ${weekKeyStr}
        )
      limit ${limit}
    `;

    let processed = 0;
    let emailsQueued = 0;
    let webhooksQueued = 0;

    for (const m of makers) {
      const emailPref = Boolean(m.email_digest_enabled);
      const hasHook = Boolean(m.has_digest_webhook);
      if (!emailPref && !hasHook) continue;

      const userId = String(m.user_id);
      const lock = await sql`
        insert into maker_digest_log (user_id, week_key)
        values (${userId}::uuid, ${weekKeyStr})
        on conflict (user_id, week_key) do nothing
        returning user_id
      `;
      if (!lock.length) continue;

      processed++;
      const metrics = await getMakerDigestMetrics(userId, String(m.maker_name), weekKeyStr);

      if (emailPref && m.email) {
        const formatted = formatMakerDigestEmail(metrics, SITE.url);
        await sql`
          insert into email_outbox (recipient, subject, body)
          values (${String(m.email)}, ${formatted.subject}, ${formatted.body})
        `;
        emailsQueued++;
      }

      if (hasHook) {
        webhooksQueued += await enqueueMakerEvent({
          userId,
          event: 'digest.weekly',
          payload: {
            weekKey: weekKeyStr,
            summaryLine: digestHeadline(metrics),
            views: metrics.views,
            clicks: metrics.clicks,
            aiFetches: metrics.liveAiRetrievals + metrics.mcpApiReads,
            liveDeliverables: metrics.newLiveLinks,
            newReviews: metrics.newReviews,
            newComments: metrics.newComments,
            url: '/dashboard/analytics?days=7',
          },
        });
      }
    }

    const [emailDispatch, webhookDispatch] = await Promise.all([
      emailConfigured() ? dispatchReviewEmails(20) : Promise.resolve({ configured: false, sent: 0, failed: 0 }),
      dispatchWebhooks(20),
    ]);

    return {
      weekKey: weekKeyStr,
      processed,
      emailsQueued,
      webhooksQueued,
      emailDispatch,
      webhookDispatch,
    };
  } catch (err) {
    if (!isMissingSchema(err)) console.error('enqueueWeeklyMakerDigests error:', err);
    return {
      weekKey: weekKeyStr,
      processed: 0,
      emailsQueued: 0,
      webhooksQueued: 0,
      emailDispatch: { configured: emailConfigured(), sent: 0, failed: 0 },
      webhookDispatch: { sent: 0, failed: 0 },
    };
  }
}
