import Link from 'next/link';
import { Award, GitCompareArrows, Link2, MousePointerClick } from 'lucide-react';
import { buildAttributedUrl, SURFACE_LABELS } from '@/lib/attribution';
import type { SurfaceAnalyticsData } from '@/lib/surface-analytics';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Section, StatGrid } from '@/components/WorkspaceUI';

export function SurfaceAnalyticsPanel({
  data,
  sampleProduct,
}: {
  data: SurfaceAnalyticsData;
  sampleProduct?: {
    slug: string;
    name: string;
    website: string;
    utmEnabled: boolean;
    utmSource: string;
    utmCampaign: string;
  } | null;
}) {
  const totalViews = data.bySurface.reduce((s, r) => s + r.views, 0);
  const totalClicks = data.totalSurfaceClicks;
  const topSurface = data.bySurface.find((s) => s.clicks > 0) ?? data.bySurface[0] ?? null;

  return (
    <Section title="Traffic by surface & attribution">
      <div className="workspace-inset space-y-5">
        <StatGrid
          stats={[
            { label: 'Attributed clicks', value: totalClicks },
            { label: 'Badge referrals', value: data.badgeReferrals },
            { label: 'Compare views', value: data.comparePairs.reduce((s, p) => s + p.views, 0) },
            {
              label: 'Top surface',
              value: topSurface ? SURFACE_LABELS[topSurface.surface].split(' ')[0] : '—',
            },
          ]}
        />

        <div>
          <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-gray-900">
            <MousePointerClick className="size-3.5 text-teal-700" /> Conversion by discovery surface
          </h3>
          {data.bySurface.length ? (
            <div className="table-scroll m-0!">
              <Table className="data-table">
                <TableHeader>
                  <TableRow>
                    <TableHead>Surface</TableHead>
                    <TableHead>Views</TableHead>
                    <TableHead>Website clicks</TableHead>
                    <TableHead>Click share</TableHead>
                    <TableHead>CTR</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.bySurface.map((row) => {
                    const share = totalClicks ? Math.round((row.clicks / totalClicks) * 100) : 0;
                    const ctr = row.views ? ((row.clicks / row.views) * 100).toFixed(1) + '%' : '—';
                    return (
                      <TableRow key={row.surface}>
                        <TableCell className="font-medium text-gray-900">
                          {SURFACE_LABELS[row.surface] ?? row.surface}
                        </TableCell>
                        <TableCell className="tabular-nums">{row.views}</TableCell>
                        <TableCell className="tabular-nums">{row.clicks}</TableCell>
                        <TableCell className="tabular-nums">{share}%</TableCell>
                        <TableCell className="tabular-nums">{ctr}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <p className="muted rounded-xl border border-dashed border-gray-200 p-4 text-xs">
              Surface breakdown records every visit and outbound click across the Weekly Board, Category pages, Alternatives, and Comparison pages ({totalViews} attributed views so far).
            </p>
          )}
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-gray-900">
              <GitCompareArrows className="size-3.5 text-indigo-600" /> Head-to-head comparisons
            </h3>
            {data.comparePairs.length ? (
              <div className="table-scroll m-0!">
                <Table className="data-table">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Matchup</TableHead>
                      <TableHead>Views</TableHead>
                      <TableHead>Your clicks</TableHead>
                      <TableHead>Click share</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.comparePairs.map((pair) => {
                      const both = pair.clicks + pair.rivalClicks;
                      const share = both ? `${Math.round((pair.clicks / both) * 100)}%` : '—';
                      return (
                        <TableRow key={`${pair.productSlug}-${pair.rivalSlug}`}>
                          <TableCell>
                            <Link
                              href={`/compare/${pair.productSlug}-vs-${pair.rivalSlug}`}
                              className="underline decoration-gray-300 underline-offset-4"
                            >
                              {pair.productName} vs {pair.rivalName}
                            </Link>
                          </TableCell>
                          <TableCell className="tabular-nums">{pair.views}</TableCell>
                          <TableCell className="tabular-nums">{pair.clicks}</TableCell>
                          <TableCell className="tabular-nums">{share}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <p className="muted rounded-xl border border-dashed border-gray-200 p-4 text-xs">
                When visitors open or click from <code>/compare/&lt;product&gt;-vs-&lt;rival&gt;</code>, matchup views and your head-to-head click share appear here.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-gray-200 bg-gray-50/50 p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-gray-900">
              <Link2 className="size-3.5 text-teal-700" /> Outbound UTM attribution preview
            </h3>
            {sampleProduct ? (
              <div className="mt-2 space-y-2.5 text-xs text-gray-600">
                <p>
                  For <strong>{sampleProduct.name}</strong>:{' '}
                  <span className="font-medium text-gray-900">
                    {sampleProduct.utmEnabled ? 'Smart UTMs enabled on human clicks' : 'UTMs disabled (raw website URL)'}
                  </span>
                  . Crawlers always see your clean canonical URL.
                </p>
                <div className="space-y-1.5 font-mono text-[11px] text-gray-800">
                  <p className="break-all rounded-lg border border-gray-200 bg-white p-2">
                    <span className="text-gray-400">Board: </span>
                    {buildAttributedUrl(sampleProduct.website, {
                      surface: 'weekly_board',
                      slug: sampleProduct.slug,
                      utmEnabled: sampleProduct.utmEnabled,
                      utmSource: sampleProduct.utmSource,
                      utmCampaign: sampleProduct.utmCampaign,
                    })}
                  </p>
                  <p className="break-all rounded-lg border border-gray-200 bg-white p-2">
                    <span className="text-gray-400">Hero: </span>
                    {buildAttributedUrl(sampleProduct.website, {
                      surface: 'product_hero',
                      slug: sampleProduct.slug,
                      utmEnabled: sampleProduct.utmEnabled,
                      utmSource: sampleProduct.utmSource,
                      utmCampaign: sampleProduct.utmCampaign,
                    })}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="flex items-center gap-1 text-[11px] text-gray-500">
                    <Award className="size-3" /> {data.badgeReferrals} badge referrals recorded
                  </span>
                  <Link href="/dashboard/products" className="text-[11px] underline">
                    Edit UTM settings →
                  </Link>
                </div>
              </div>
            ) : (
              <p className="muted mt-2 text-xs">
                Add a product to preview how Launchboard tags outbound clicks in your GA4 or Plausible analytics.
              </p>
            )}
          </div>
        </div>
      </div>
    </Section>
  );
}
