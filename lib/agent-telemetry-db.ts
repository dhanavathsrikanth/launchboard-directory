import 'server-only';
import { createHash } from 'node:crypto';
import { sql } from './db';
import {
  shouldRecordBurst,
  sanitizeAgentQuery,
  type AgentChannel,
  type AgentFamily,
  type AgentIntent,
} from './agent-telemetry';
import { dateWindow } from './workspace-view';
import { scoreProductReadiness, type OnsiteAeoResult, type ReadinessReport } from './readiness-score';
import { notifyAiSpikeIfCrossed } from './webhook-outbox';

const MISSING_MIGRATION_CODES = new Set(['42P01', '42703']);
function isMissingSchema(err: unknown): boolean {
  const code = (err as { code?: string; cause?: { code?: string } })?.code ?? (err as { cause?: { code?: string } })?.cause?.code;
  return Boolean(code && MISSING_MIGRATION_CODES.has(code));
}

export function clientKeyFromHeaders(headers: Headers): string {
  const ip = (headers.get('x-forwarded-for') ?? headers.get('x-real-ip') ?? 'unknown').split(',')[0].trim();
  const ua = (headers.get('user-agent') ?? '').slice(0, 80);
  return createHash('sha256').update(`${ip}|${ua}`).digest('hex').slice(0, 16);
}

export async function recordLlmsTxtBotHit({
  family,
  intent,
  clientKey = 'anon',
}: {
  family: AgentFamily;
  intent: AgentIntent;
  clientKey?: string;
}): Promise<void> {
  if (!shouldRecordBurst(`${clientKey}|llms_txt|${family}|${intent}`)) return;
  try {
    await sql`
      insert into product_agent_daily (product_id, day, channel, agent_family, intent, hits)
      select id, to_char(now() at time zone 'UTC', 'YYYY-MM-DD'), 'llms_txt', ${family}, ${intent}, 1
      from products
      where status = 'approved'
      order by created_at desc
      limit 10
      on conflict (product_id, day, channel, agent_family, intent)
      do update set hits = product_agent_daily.hits + 1, updated_at = now()
    `;
  } catch (err) {
    if (!isMissingSchema(err)) console.error('llms.txt telemetry error:', err);
  }
}

export async function recordAgentHit({
  productId,
  channel,
  family,
  intent,
  clientKey = 'anon',
}: {
  productId: string;
  channel: AgentChannel;
  family: AgentFamily;
  intent: AgentIntent;
  clientKey?: string;
}): Promise<void> {
  if (!shouldRecordBurst(`${clientKey}|${productId}|${channel}|${family}|${intent}`)) return;
  try {
    await sql`
      insert into product_agent_daily (product_id, day, channel, agent_family, intent, hits)
      values (${productId}::uuid, to_char(now() at time zone 'UTC', 'YYYY-MM-DD'), ${channel}, ${family}, ${intent}, 1)
      on conflict (product_id, day, channel, agent_family, intent)
      do update set hits = product_agent_daily.hits + 1, updated_at = now()
    `;
    if (intent !== 'crawler_index') {
      await notifyAiSpikeIfCrossed([productId], channel);
    }
  } catch (err) {
    if (!isMissingSchema(err)) console.error('Agent hit telemetry error:', err);
  }
}

export async function recordAgentMatchBatch({
  productIds,
  channel,
  family,
  intent,
  query,
  clientKey = 'anon',
}: {
  productIds: string[];
  channel: AgentChannel;
  family: AgentFamily;
  intent: AgentIntent;
  query?: string;
  clientKey?: string;
}): Promise<void> {
  const capped = [...new Set(productIds)].slice(0, 10);
  if (!capped.length) return;
  const queryNorm = sanitizeAgentQuery(query);
  if (!shouldRecordBurst(`${clientKey}|batch|${channel}|${family}|${intent}|${queryNorm}|${capped[0]}`)) {
    return;
  }
  try {
    await sql`
      insert into product_agent_daily (product_id, day, channel, agent_family, intent, hits)
      select id, to_char(now() at time zone 'UTC', 'YYYY-MM-DD'), ${channel}, ${family}, ${intent}, 1
      from unnest(${capped}::uuid[]) as id
      on conflict (product_id, day, channel, agent_family, intent)
      do update set hits = product_agent_daily.hits + 1, updated_at = now()
    `;
    if (queryNorm && (channel === 'mcp' || channel === 'rest_api')) {
      await sql`
        insert into product_agent_queries (product_id, day, channel, query_norm, hits)
        select id, to_char(now() at time zone 'UTC', 'YYYY-MM-DD'), ${channel}, ${queryNorm}, 1
        from unnest(${capped}::uuid[]) as id
        on conflict (product_id, day, channel, query_norm)
        do update set hits = product_agent_queries.hits + 1
      `;
    }
    if (intent !== 'crawler_index') {
      await notifyAiSpikeIfCrossed(capped, channel);
    }
  } catch (err) {
    if (!isMissingSchema(err)) console.error('Agent batch telemetry error:', err);
  }
}

export interface AgentAnalyticsData {
  series: { day: string; liveRetrievals: number; crawlers: number; mcpApi: number }[];
  byFamily: { family: AgentFamily; hits: number }[];
  byChannel: { channel: AgentChannel; hits: number }[];
  topQueries: { query: string; channel: string; hits: number; productName: string }[];
  totals: {
    totalHits: number;
    liveRetrievals: number;
    crawlers: number;
    mcpApi: number;
    queryMatches: number;
  };
  byProduct: Record<string, { totalHits: number; liveRetrievals: number; mcpApi: number }>;
}

export async function getProductAgentAnalytics(
  userId: string,
  days = 30,
  productId = '',
): Promise<AgentAnalyticsData> {
  const windowDays = dateWindow(days);
  const since = windowDays[0];
  const emptySeries = windowDays.map((day) => ({ day, liveRetrievals: 0, crawlers: 0, mcpApi: 0 }));
  const empty: AgentAnalyticsData = {
    series: emptySeries,
    byFamily: [],
    byChannel: [],
    topQueries: [],
    totals: { totalHits: 0, liveRetrievals: 0, crawlers: 0, mcpApi: 0, queryMatches: 0 },
    byProduct: {},
  };

  try {
    const [dailyRows, queryRows] = await Promise.all([
      sql`
        select d.product_id, d.day, d.channel, d.agent_family, d.intent, d.hits
        from product_agent_daily d
        join products p on p.id = d.product_id
        where p.maker_id = ${userId}::uuid
          and d.day >= ${since}
          and (${productId} = '' or p.id::text = ${productId})
      `,
      sql`
        select q.query_norm, q.channel, sum(q.hits)::int as hits, min(p.name) as product_name
        from product_agent_queries q
        join products p on p.id = q.product_id
        where p.maker_id = ${userId}::uuid
          and q.day >= ${since}
          and (${productId} = '' or p.id::text = ${productId})
        group by q.query_norm, q.channel
        order by hits desc, q.query_norm asc
        limit 20
      `,
    ]);

    const dayMap = new Map(emptySeries.map((r) => [r.day, { ...r }]));
    const familyMap = new Map<AgentFamily, number>();
    const channelMap = new Map<AgentChannel, number>();
    const productMap: Record<string, { totalHits: number; liveRetrievals: number; mcpApi: number }> = {};

    let totalHits = 0;
    let liveRetrievals = 0;
    let crawlers = 0;
    let mcpApi = 0;

    for (const r of dailyRows) {
      const pid = String(r.product_id);
      const day = String(r.day);
      const channel = String(r.channel) as AgentChannel;
      const family = String(r.agent_family) as AgentFamily;
      const intent = String(r.intent) as AgentIntent;
      const hits = Number(r.hits ?? 0);
      totalHits += hits;

      const isMcpOrApi = channel === 'mcp' || channel === 'rest_api' || channel === 'markdown';
      const isCrawler = intent === 'crawler_index';
      const isLive = !isCrawler && !isMcpOrApi;

      if (isCrawler) crawlers += hits;
      else if (isMcpOrApi) mcpApi += hits;
      else liveRetrievals += hits;

      const bucket = dayMap.get(day);
      if (bucket) {
        if (isCrawler) bucket.crawlers += hits;
        else if (isMcpOrApi) bucket.mcpApi += hits;
        else bucket.liveRetrievals += hits;
      }

      familyMap.set(family, (familyMap.get(family) ?? 0) + hits);
      channelMap.set(channel, (channelMap.get(channel) ?? 0) + hits);

      if (!productMap[pid]) productMap[pid] = { totalHits: 0, liveRetrievals: 0, mcpApi: 0 };
      productMap[pid].totalHits += hits;
      if (isMcpOrApi) productMap[pid].mcpApi += hits;
      else if (!isCrawler) productMap[pid].liveRetrievals += hits;
    }

    const topQueries = queryRows.map((q) => ({
      query: String(q.query_norm),
      channel: String(q.channel),
      hits: Number(q.hits ?? 0),
      productName: String(q.product_name ?? ''),
    }));

    return {
      series: windowDays.map((day) => dayMap.get(day)!),
      byFamily: [...familyMap.entries()]
        .map(([family, hits]) => ({ family, hits }))
        .sort((a, b) => b.hits - a.hits),
      byChannel: [...channelMap.entries()]
        .map(([channel, hits]) => ({ channel, hits }))
        .sort((a, b) => b.hits - a.hits),
      topQueries,
      totals: {
        totalHits,
        liveRetrievals,
        crawlers,
        mcpApi,
        queryMatches: topQueries.reduce((s, q) => s + q.hits, 0),
      },
      byProduct: productMap,
    };
  } catch (err) {
    if (!isMissingSchema(err)) console.error('Agent analytics query error:', err);
    return empty;
  }
}

export async function saveReadinessAudit(
  productId: string,
  report: ReadinessReport,
  onsite: OnsiteAeoResult | null,
): Promise<void> {
  try {
    await sql`
      insert into product_readiness_audits (product_id, listing_score, onsite_score, total_score, breakdown, onsite_checks, audited_at)
      values (
        ${productId}::uuid,
        ${report.listingScore},
        ${report.onsiteScore},
        ${report.totalScore},
        ${JSON.stringify(report.pillarScores)}::jsonb,
        ${JSON.stringify(onsite ?? {})}::jsonb,
        now()
      )
      on conflict (product_id) do update set
        listing_score = excluded.listing_score,
        onsite_score = excluded.onsite_score,
        total_score = excluded.total_score,
        breakdown = excluded.breakdown,
        onsite_checks = case
          when excluded.onsite_checks = '{}'::jsonb then product_readiness_audits.onsite_checks
          else excluded.onsite_checks
        end,
        audited_at = now()
    `;
  } catch (err) {
    if (!isMissingSchema(err)) console.error('Save readiness audit error:', err);
  }
}

export async function getReadinessAudit(productId: string): Promise<{
  totalScore: number;
  listingScore: number;
  onsiteScore: number;
  onsite: OnsiteAeoResult | null;
  auditedAt: string | null;
} | null> {
  try {
    const rows = await sql`
      select listing_score, onsite_score, total_score, onsite_checks, audited_at
      from product_readiness_audits
      where product_id = ${productId}::uuid
      limit 1
    `;
    const row = rows[0];
    if (!row) return null;
    const rawOnsite = row.onsite_checks as Record<string, unknown> | null;
    const onsite =
      rawOnsite && typeof rawOnsite.checkedAt === 'string'
        ? (rawOnsite as unknown as OnsiteAeoResult)
        : null;
    return {
      listingScore: Number(row.listing_score),
      onsiteScore: Number(row.onsite_score),
      totalScore: Number(row.total_score),
      onsite,
      auditedAt: row.audited_at ? String(row.audited_at) : null,
    };
  } catch (err) {
    if (!isMissingSchema(err)) console.error('Get readiness audit error:', err);
    return null;
  }
}

export async function getReadinessScoresForProducts(
  productIds: string[],
): Promise<Map<string, { listingScore: number; onsiteScore: number; totalScore: number }>> {
  const map = new Map<string, { listingScore: number; onsiteScore: number; totalScore: number }>();
  if (!productIds.length) return map;
  try {
    const rows = await sql`
      select product_id, listing_score, onsite_score, total_score
      from product_readiness_audits
      where product_id = any(${productIds}::uuid[])
    `;
    for (const r of rows) {
      map.set(String(r.product_id), {
        listingScore: Number(r.listing_score),
        onsiteScore: Number(r.onsite_score),
        totalScore: Number(r.total_score),
      });
    }
  } catch (err) {
    if (!isMissingSchema(err)) console.error('Readiness map query error:', err);
  }
  return map;
}

export async function getCategoryReadinessBenchmark(productId: string): Promise<{
  categoryName: string;
  peerCount: number;
  medianScore: number;
  topQuartileAvg: number;
} | null> {
  try {
    const rows = await sql`
      with target_cat as (
        select pc.category_id, c.name
        from product_categories pc
        join categories c on c.id = pc.category_id
        where pc.product_id = ${productId}::uuid
        limit 1
      ),
      peers as (
        select a.total_score
        from product_readiness_audits a
        join product_categories pc on pc.product_id = a.product_id
        join products p on p.id = a.product_id
        join target_cat tc on tc.category_id = pc.category_id
        where p.status = 'approved'
      ),
      ranked as (
        select total_score, ntile(4) over (order by total_score desc) as quartile
        from peers
      )
      select
        (select name from target_cat) as category_name,
        (select count(*)::int from peers) as peer_count,
        (select coalesce(percentile_cont(0.5) within group (order by total_score), 0)::int from peers) as median_score,
        (select coalesce(round(avg(total_score)), 0)::int from ranked where quartile = 1) as top_quartile_avg
    `;
    const row = rows[0];
    if (!row || !row.category_name || Number(row.peer_count) < 2) return null;
    return {
      categoryName: String(row.category_name),
      peerCount: Number(row.peer_count),
      medianScore: Number(row.median_score),
      topQuartileAvg: Number(row.top_quartile_avg),
    };
  } catch (err) {
    if (!isMissingSchema(err)) console.error('Category benchmark query error:', err);
    return null;
  }
}

export { scoreProductReadiness };

export async function refreshListingReadiness(productId: string): Promise<void> {
  try {
    const [prodRows, detailRows, catRows, reviewRows, existing] = await Promise.all([
      sql`select id, name, tagline, description, website, logo_url, pricing_type, maker_id from products where id = ${productId}::uuid limit 1`,
      sql`select data from product_details where product_id = ${productId}::uuid limit 1`,
      sql`select count(*)::int as count from product_categories where product_id = ${productId}::uuid`,
      sql`select count(*)::int as count from reviews where product_id = ${productId}::uuid and status = 'visible'`,
      getReadinessAudit(productId),
    ]);
    const p = prodRows[0];
    if (!p) return;
    const rawData = (detailRows[0]?.data ?? {}) as Record<string, unknown>;
    const pending = (rawData.pendingRevision as Record<string, unknown> | undefined);
    const activeExtra = pending ? { ...rawData, ...pending } : rawData;
    const makerId = p.maker_id ? String(p.maker_id) : '';
    let makerPercent = 0;
    if (makerId) {
      const mp = await sql`select username, data from maker_profiles where user_id = ${makerId}::uuid limit 1`;
      if (mp[0]) {
        const d = (mp[0].data ?? {}) as Record<string, string>;
        const uname = String(mp[0].username ?? '');
        const keys = ['firstName', 'username', 'headline', 'bio', 'country', 'website'];
        const filled = keys.filter((k) => (k === 'username' ? uname : d[k])?.trim()).length;
        makerPercent = Math.round((filled / keys.length) * 100);
      }
    }
    const input = {
      name: String(pending?.name ?? p.name),
      tagline: String(pending?.tagline ?? p.tagline),
      description: String(pending?.description ?? p.description ?? ''),
      logoUrl: String(pending?.logoUrl ?? p.logo_url ?? ''),
      website: String(pending?.website ?? p.website),
      pricingType: String(pending?.pricingType ?? p.pricing_type),
      startingPrice: typeof activeExtra.startingPrice === 'number' ? activeExtra.startingPrice : null,
      currency: typeof activeExtra.currency === 'string' ? activeExtra.currency : null,
      categoriesCount: Array.isArray(pending?.categoryIds) ? pending.categoryIds.length : Number(catRows[0]?.count ?? 0),
      platforms: Array.isArray(activeExtra.platforms) ? (activeExtra.platforms as string[]) : [],
      audience: Array.isArray(activeExtra.audience) ? (activeExtra.audience as string[]) : [],
      useCases: Array.isArray(activeExtra.useCases) ? (activeExtra.useCases as string[]) : [],
      tags: Array.isArray(activeExtra.tags) ? (activeExtra.tags as string[]) : [],
      tech: Array.isArray(activeExtra.tech) ? (activeExtra.tech as string[]) : [],
      alternatives: Array.isArray(activeExtra.alternatives) ? (activeExtra.alternatives as string[]) : [],
      problem: typeof activeExtra.problem === 'string' ? activeExtra.problem : '',
      solution: typeof activeExtra.solution === 'string' ? activeExtra.solution : '',
      unique: typeof activeExtra.unique === 'string' ? activeExtra.unique : '',
      screenshotsCount: Array.isArray(activeExtra.screenshots) ? activeExtra.screenshots.length : 0,
      hasVideo: typeof activeExtra.video === 'string' && /^https?:\/\//i.test(activeExtra.video),
      reviewsCount: Number(reviewRows[0]?.count ?? 0),
      makerProfilePercent: makerPercent,
      badgeValid: activeExtra.badgeValid === true,
    };
    const report = scoreProductReadiness(input, existing?.onsite ?? null);
    await saveReadinessAudit(productId, report, existing?.onsite ?? null);
  } catch (err) {
    if (!isMissingSchema(err)) console.error('Refresh listing readiness error:', err);
  }
}
