import Link from 'next/link';
import { Bot, Cpu, Search, Sparkles } from 'lucide-react';
import {
  AGENT_CHANNEL_LABELS,
  AGENT_FAMILY_LABELS,
} from '@/lib/agent-telemetry';
import type { AgentAnalyticsData } from '@/lib/agent-telemetry-db';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Section, StatGrid } from '@/components/WorkspaceUI';

export function AgentAnalyticsPanel({
  data,
  avgReadiness,
  benchmark,
  days,
}: {
  data: AgentAnalyticsData;
  avgReadiness: number | null;
  benchmark: {
    categoryName: string;
    peerCount: number;
    medianScore: number;
    topQuartileAvg: number;
  } | null;
  days: number;
}) {
  const maxDay = Math.max(
    1,
    ...data.series.map((d) => d.liveRetrievals + d.mcpApi + d.crawlers),
  );

  return (
    <>
      <Section title="AI & agent discovery">
        <div className="workspace-inset">
          <StatGrid
            stats={[
              { label: 'AI & agent fetches', value: data.totals.totalHits },
              { label: 'Live AI retrievals', value: data.totals.liveRetrievals },
              { label: 'MCP & API reads', value: data.totals.mcpApi },
              {
                label: 'Avg. AI readiness',
                value: avgReadiness !== null ? `${avgReadiness}/100` : '—',
              },
            ]}
          />

          {benchmark && avgReadiness !== null && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50/50 p-4 text-xs text-gray-800">
              <div className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-teal-700" />
                <div>
                  <p className="font-semibold text-gray-900">
                    {benchmark.categoryName} readiness benchmark ({benchmark.peerCount} approved peers)
                  </p>
                  <p className="mt-1 text-gray-600">
                    Your score: <strong>{avgReadiness}/100</strong> · Category median:{' '}
                    <strong>{benchmark.medianScore}/100</strong> · Top-quartile average:{' '}
                    <strong>{benchmark.topQuartileAvg}/100</strong>
                  </p>
                </div>
              </div>
              <Link href="/dashboard/products" className="button-secondary text-[11px]">
                Improve score →
              </Link>
            </div>
          )}

          <div className="mt-5 rounded-xl border border-gray-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600">
              <span className="font-medium text-gray-900">
                Daily AI &amp; machine reads ({days} UTC days)
              </span>
              <div className="flex flex-wrap gap-3 text-[11px]">
                <span className="flex items-center gap-1.5">
                  <i className="inline-block size-2 rounded-xs bg-teal-600" />
                  Live AI retrievals
                </span>
                <span className="flex items-center gap-1.5">
                  <i className="inline-block size-2 rounded-xs bg-indigo-500" />
                  MCP / Markdown / API
                </span>
                <span className="flex items-center gap-1.5">
                  <i className="inline-block size-2 rounded-xs bg-slate-400" />
                  Index crawlers
                </span>
              </div>
            </div>

            <div className="mt-4 flex h-28 items-end gap-1 border-b border-gray-200 pt-2">
              {data.series.map((day) => {
                const liveH = (day.liveRetrievals / maxDay) * 100;
                const mcpH = (day.mcpApi / maxDay) * 100;
                const crawlH = (day.crawlers / maxDay) * 100;
                const total = day.liveRetrievals + day.mcpApi + day.crawlers;
                return (
                  <div
                    key={day.day}
                    className="flex h-full flex-1 flex-col justify-end"
                    title={`${day.day}: ${day.liveRetrievals} live AI · ${day.mcpApi} MCP/API · ${day.crawlers} crawlers`}
                  >
                    {total > 0 && (
                      <div className="flex w-full flex-col justify-end overflow-hidden rounded-t-xs">
                        {day.crawlers > 0 && (
                          <span className="block w-full bg-slate-400" style={{ height: `${Math.max(2, crawlH)}%` }} />
                        )}
                        {day.mcpApi > 0 && (
                          <span className="block w-full bg-indigo-500" style={{ height: `${Math.max(2, mcpH)}%` }} />
                        )}
                        {day.liveRetrievals > 0 && (
                          <span className="block w-full bg-teal-600" style={{ height: `${Math.max(2, liveH)}%` }} />
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-2 flex justify-between font-mono text-[10px] text-gray-500">
              <span>{data.series[0]?.day}</span>
              <span>{data.series[data.series.length - 1]?.day}</span>
            </div>
            {!data.totals.totalHits && (
              <p className="muted mt-3 text-xs">
                No AI assistant, MCP, or crawler fetches recorded yet for this window. Approved products are discoverable via{' '}
                <code>/api/md/[slug]</code>, <code>/api/mcp</code>, <code>/api/v1/products</code>, and <code>/llms.txt</code>.
              </p>
            )}
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-gray-900">
                <Bot className="size-3.5 text-teal-700" /> By AI family
              </h3>
              {data.byFamily.length ? (
                <div className="table-scroll m-0!">
                  <Table className="data-table">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Agent / Client</TableHead>
                        <TableHead>Fetches</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.byFamily.map((row) => (
                        <TableRow key={row.family}>
                          <TableCell>{AGENT_FAMILY_LABELS[row.family] ?? row.family}</TableCell>
                          <TableCell className="tabular-nums">{row.hits}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <p className="muted rounded-xl border border-dashed border-gray-200 p-4 text-xs">
                  Waiting for first agent fetch.
                </p>
              )}
            </div>

            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-gray-900">
                <Cpu className="size-3.5 text-indigo-600" /> By machine channel
              </h3>
              {data.byChannel.length ? (
                <div className="table-scroll m-0!">
                  <Table className="data-table">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Channel</TableHead>
                        <TableHead>Fetches</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.byChannel.map((row) => (
                        <TableRow key={row.channel}>
                          <TableCell>{AGENT_CHANNEL_LABELS[row.channel] ?? row.channel}</TableCell>
                          <TableCell className="tabular-nums">{row.hits}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <p className="muted rounded-xl border border-dashed border-gray-200 p-4 text-xs">
                  Waiting for first channel fetch.
                </p>
              )}
            </div>
          </div>

          <div className="mt-5">
            <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-gray-900">
              <Search className="size-3.5 text-gray-600" /> Agent query radar (MCP &amp; REST searches)
            </h3>
            {data.topQueries.length ? (
              <div className="table-scroll m-0!">
                <Table className="data-table">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Query / Category</TableHead>
                      <TableHead>Product matched</TableHead>
                      <TableHead>Channel</TableHead>
                      <TableHead>Matches</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.topQueries.map((q) => (
                      <TableRow key={`${q.query}-${q.channel}-${q.productName}`}>
                        <TableCell className="font-mono text-xs">{q.query}</TableCell>
                        <TableCell>{q.productName}</TableCell>
                        <TableCell className="uppercase text-[11px]">{q.channel}</TableCell>
                        <TableCell className="tabular-nums">{q.hits}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <p className="muted rounded-xl border border-dashed border-gray-200 p-4 text-xs">
                When AI agents query <code>search</code> via MCP or <code>/api/v1/products?q=...</code> and your product ranks in the top 10, the matched terms appear here.
              </p>
            )}
          </div>
        </div>
      </Section>
    </>
  );
}
