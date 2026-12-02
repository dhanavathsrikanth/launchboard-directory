'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, CircleAlert, Copy, RefreshCw, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { AiPreviewItem, OnsiteAeoResult, ReadinessReport } from '@/lib/readiness-score';

interface ReadinessInspectorProps {
  productId: string;
  slug: string;
  productName: string;
  website: string;
  initialReport: ReadinessReport;
  initialOnsite: OnsiteAeoResult | null;
  aiPreview: AiPreviewItem[];
  markdownTwin: string;
  mcpPayloadJson: string;
  llmsSnippet: string;
  jsonLdSnippet: string;
  robotsSnippet: string;
}

type InspectorTab = 'preview' | 'markdown' | 'mcp' | 'fixkit';

export function ReadinessInspector({
  productId,
  slug,
  productName,
  website,
  initialReport,
  initialOnsite,
  aiPreview,
  markdownTwin,
  mcpPayloadJson,
  llmsSnippet,
  jsonLdSnippet,
  robotsSnippet,
}: ReadinessInspectorProps) {
  const [report, setReport] = useState<ReadinessReport>(initialReport);
  const [onsite, setOnsite] = useState<OnsiteAeoResult | null>(initialOnsite);
  const [tab, setTab] = useState<InspectorTab>('preview');
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState('');

  async function runOnsiteCheck() {
    setChecking(true);
    setCheckError('');
    try {
      const response = await fetch(`/api/readiness/${encodeURIComponent(slug)}`, { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not inspect this website.');
      if (data.report) setReport(data.report);
      if (data.onsite) setOnsite(data.onsite);
      toast.success('Website AEO check completed');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not inspect this website.';
      setCheckError(message);
      toast.error(message);
    } finally {
      setChecking(false);
    }
  }

  async function copyText(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied`);
    } catch {
      toast.error('Copy failed. Select the text manually.');
    }
  }

  const gradeTone =
    report.grade === 'ai-ready'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
      : report.grade === 'good'
        ? 'border-amber-200 bg-amber-50 text-amber-800'
        : 'border-rose-200 bg-rose-50 text-rose-800';

  return (
    <section
      className="mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white"
      aria-labelledby="ai-readiness-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 bg-gray-50/70 p-5 sm:p-7">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[.16em] text-gray-500">
            AI visibility &amp; AEO readiness
          </p>
          <h2 id="ai-readiness-heading" className="mt-2 text-lg font-semibold text-gray-900">
            How AI assistants &amp; search engines read {productName}
          </h2>
          <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-gray-600">
            Measures how complete and machine-accessible your product facts are on Launchboard (85 pts) and your own website (15 pts). Does not guarantee rankings or citations.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-3xl font-bold tracking-tight tabular-nums text-gray-900">
              {report.totalScore}
              <span className="text-sm font-normal text-gray-400">/100</span>
            </div>
            <Badge variant="outline" className={`mt-1 text-[10px] ${gradeTone}`}>
              {report.gradeLabel}
            </Badge>
          </div>
        </div>
      </div>

      <div className="space-y-6 p-5 sm:p-7">
        <div className="grid gap-3 sm:grid-cols-5">
          {Object.entries(report.pillarScores).map(([key, pillar]) => {
            const pct = pillar.max ? Math.round((pillar.score / pillar.max) * 100) : 0;
            return (
              <div key={key} className="rounded-xl border border-gray-200 p-3">
                <p className="text-[11px] font-medium text-gray-600">{pillar.label}</p>
                <p className="mt-1 text-base font-semibold tabular-nums text-gray-900">
                  {pillar.score}
                  <span className="text-xs font-normal text-gray-400">/{pillar.max}</span>
                </p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-teal-600 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50/50 p-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900">Own-site AEO bridge check</p>
            <p className="mt-1 break-all text-xs text-gray-500">
              Inspects <span className="font-mono">{website}</span> for{' '}
              <code>/robots.txt</code> AI search bot access, <code>/llms.txt</code>, and{' '}
              <code>SoftwareApplication</code> JSON-LD.
            </p>
            {onsite && (
              <p className="mt-1.5 text-[11px] text-gray-600">
                Last checked {new Date(onsite.checkedAt).toLocaleString('en-US', { timeZone: 'UTC' })} UTC ·{' '}
                {onsite.robotsAllowsAiSearch ? 'AI bots allowed' : 'AI bots restricted'} ·{' '}
                {onsite.llmsPresent ? 'llms.txt found' : 'No llms.txt'} ·{' '}
                {onsite.hasSoftwareSchema ? 'JSON-LD found' : 'No SoftwareApplication JSON-LD'}
              </p>
            )}
            {checkError && <p className="mt-1.5 text-xs text-red-700">{checkError}</p>}
          </div>
          <Button
            type="button"
            variant="outline"
            className="button-secondary shrink-0"
            onClick={runOnsiteCheck}
            disabled={checking}
          >
            <RefreshCw className={`size-3.5 ${checking ? 'animate-spin' : ''}`} />
            {checking ? 'Checking domain…' : onsite ? 'Re-run website check' : 'Run website AEO check'}
          </Button>
        </div>

        {report.topFixes.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-gray-900">Highest-impact improvements</h3>
            <ul className="mt-3 space-y-2">
              {report.topFixes.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-gray-200 p-3.5 text-xs"
                >
                  <div className="flex items-start gap-2.5">
                    <CircleAlert className="mt-0.5 size-4 shrink-0 text-amber-600" />
                    <div>
                      <p className="font-medium text-gray-900">
                        {item.label}{' '}
                        <span className="ml-1 font-mono text-[11px] text-teal-700">
                          +{item.maxPoints - item.points} pts
                        </span>
                      </p>
                      <p className="mt-1 text-gray-600">{item.fix}</p>
                    </div>
                  </div>
                  {item.fieldAnchor && (
                    <Link
                      href={`/dashboard/products/${productId}/edit#${item.fieldAnchor}`}
                      className="button-secondary shrink-0 text-[11px]"
                    >
                      Fix in editor →
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-teal-700" />
              <h3 className="text-sm font-semibold text-gray-900">See what AI sees</h3>
            </div>
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="AI payload views">
              {(
                [
                  ['preview', 'AI Answer Preview'],
                  ['markdown', 'Markdown Twin'],
                  ['mcp', 'MCP Payload'],
                  ['fixkit', 'Own-Site Fix Kit'],
                ] as const
              ).map(([key, label]) => (
                <Button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  size="sm"
                  variant={tab === key ? 'default' : 'outline'}
                  className={tab === key ? 'button-primary text-xs' : 'button-secondary text-xs'}
                  onClick={() => setTab(key)}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>

          {tab === 'preview' && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {aiPreview.map((item) => (
                <article key={item.question} className="rounded-xl border border-gray-200 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-xs font-semibold text-gray-900">{item.question}</h4>
                    <Badge
                      variant="outline"
                      className={
                        item.status === 'complete'
                          ? 'border-emerald-200 bg-emerald-50 text-[10px] text-emerald-800'
                          : item.status === 'partial'
                            ? 'border-amber-200 bg-amber-50 text-[10px] text-amber-800'
                            : 'border-rose-200 bg-rose-50 text-[10px] text-rose-800'
                      }
                    >
                      {item.status === 'complete' ? (
                        <CheckCircle2 className="mr-1 size-3" />
                      ) : null}
                      {item.status}
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-gray-600">{item.answer}</p>
                </article>
              ))}
            </div>
          )}

          {tab === 'markdown' && (
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>
                  Served at <code>/api/md/{slug}</code> once approved.
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="button-secondary text-xs"
                  onClick={() => copyText(markdownTwin, 'Markdown twin')}
                >
                  <Copy className="size-3" /> Copy Markdown
                </Button>
              </div>
              <pre className="max-h-72 overflow-auto rounded-xl border border-gray-200 bg-gray-50 p-4 font-mono text-[11px] leading-relaxed text-gray-800 whitespace-pre-wrap">
                {markdownTwin}
              </pre>
            </div>
          )}

          {tab === 'mcp' && (
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>
                  Returned by <code>POST /api/mcp</code> (<code>tools/call: product</code>).
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="button-secondary text-xs"
                  onClick={() => copyText(mcpPayloadJson, 'MCP JSON')}
                >
                  <Copy className="size-3" /> Copy JSON
                </Button>
              </div>
              <pre className="max-h-72 overflow-auto rounded-xl border border-gray-200 bg-gray-50 p-4 font-mono text-[11px] leading-relaxed text-gray-800">
                {mcpPayloadJson}
              </pre>
            </div>
          )}

          {tab === 'fixkit' && (
            <div className="mt-4 space-y-4">
              {[
                {
                  title: '1. Publish /llms.txt on your domain root',
                  code: llmsSnippet,
                  label: 'llms.txt snippet',
                },
                {
                  title: '2. Add SoftwareApplication JSON-LD to your homepage <head>',
                  code: jsonLdSnippet,
                  label: 'JSON-LD snippet',
                },
                {
                  title: '3. Allow AI search retrievers in /robots.txt',
                  code: robotsSnippet,
                  label: 'robots.txt snippet',
                },
              ].map((block) => (
                <div key={block.label} className="rounded-xl border border-gray-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-semibold text-gray-900">{block.title}</h4>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="button-secondary text-xs"
                      onClick={() => copyText(block.code, block.label)}
                    >
                      <Copy className="size-3" /> Copy
                    </Button>
                  </div>
                  <pre className="mt-2 max-h-48 overflow-auto rounded-lg bg-gray-50 p-3 font-mono text-[11px] text-gray-800 whitespace-pre-wrap">
                    {block.code}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
