'use client';

import { useState } from 'react';
import { Copy, Download, Megaphone, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { LaunchKitBundle, LaunchProofSummary } from '@/lib/launch-kit';

type CopyTab = 'thread' | 'single' | 'linkedin' | 'community' | 'press';

export function LaunchKit({
  slug,
  productName,
  isApproved,
  proof,
  kit,
}: {
  slug: string;
  productName: string;
  isApproved: boolean;
  proof: LaunchProofSummary;
  kit: LaunchKitBundle;
}) {
  const [tab, setTab] = useState<CopyTab>('thread');
  const [cardVariant, setCardVariant] = useState<'milestone' | 'og'>('milestone');
  const [cardFormat, setCardFormat] = useState<'wide' | 'square'>('wide');

  const cardUrl = `/api/product-card/${encodeURIComponent(slug)}?variant=${cardVariant}&format=${cardFormat}`;

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied`);
    } catch {
      toast.error('Copy failed. Select the text manually.');
    }
  }

  function downloadMarkdown() {
    const href = URL.createObjectURL(new Blob([kit.pressKitMarkdown], { type: 'text/markdown;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = href;
    a.download = `${slug}-launch-press-kit.md`;
    a.click();
    URL.revokeObjectURL(href);
  }

  return (
    <section
      className="mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white"
      aria-labelledby="launch-kit-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 bg-gray-50/70 p-5 sm:p-7">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[.16em] text-gray-500">
            Launch proof &amp; distribution kit
          </p>
          <h2 id="launch-kit-heading" className="mt-2 flex items-center gap-2 text-lg font-semibold text-gray-900">
            <Megaphone className="size-4 text-amber-600" />
            Share {productName}
          </h2>
          <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-gray-600">
            Ready-to-publish launch posts, downloadable milestone PNG cards, and a Markdown press kit generated directly from your verified product facts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="border-amber-200 bg-amber-50 text-xs text-amber-900">
            <Trophy className="mr-1 size-3" />
            {proof.hasLaunched && proof.rank > 0
              ? `${proof.finalized ? 'Final rank' : 'Live rank'} #${proof.rank} · ${proof.launchWeek}`
              : proof.launchWeek || 'Scheduled'}
          </Badge>
        </div>
      </div>

      <div className="space-y-6 p-5 sm:p-7">
        {isApproved ? (
          <div className="rounded-xl border border-gray-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Downloadable milestone &amp; social cards</h3>
                <p className="mt-1 text-xs text-gray-500">
                  Attach directly to X, LinkedIn, Product updates, or your changelog.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant={cardVariant === 'milestone' ? 'default' : 'outline'}
                  className={cardVariant === 'milestone' ? 'button-primary text-xs' : 'button-secondary text-xs'}
                  onClick={() => setCardVariant('milestone')}
                >
                  Milestone dark
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={cardVariant === 'og' ? 'default' : 'outline'}
                  className={cardVariant === 'og' ? 'button-primary text-xs' : 'button-secondary text-xs'}
                  onClick={() => setCardVariant('og')}
                >
                  Light card
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={cardFormat === 'wide' ? 'default' : 'outline'}
                  className={cardFormat === 'wide' ? 'button-primary text-xs' : 'button-secondary text-xs'}
                  onClick={() => setCardFormat('wide')}
                >
                  1200×630
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={cardFormat === 'square' ? 'default' : 'outline'}
                  className={cardFormat === 'square' ? 'button-primary text-xs' : 'button-secondary text-xs'}
                  onClick={() => setCardFormat('square')}
                >
                  1080×1080
                </Button>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cardUrl}
                alt={`${productName} social milestone card`}
                className="max-h-56 w-auto rounded-xl border border-gray-200 object-contain"
              />
              <a
                href={`${cardUrl}&download=1`}
                className="button-primary shrink-0 self-start text-xs"
              >
                <Download className="size-3.5" /> Download PNG
              </a>
            </div>
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-gray-200 p-4 text-xs text-gray-500">
            Your milestone PNG card unlocks as soon as this listing is approved and public. You can already copy or preview your social announcement copy below.
          </p>
        )}

        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-3">
            <h3 className="text-sm font-semibold text-gray-900">Pre-filled announcement copy</h3>
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Launch copy formats">
              {(
                [
                  ['thread', 'X Thread'],
                  ['single', 'Single Post'],
                  ['linkedin', 'LinkedIn'],
                  ['community', 'Community Blurb'],
                  ['press', 'Press Kit (.md)'],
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

          {tab === 'thread' && (
            <div className="mt-4 space-y-3">
              {kit.xThread.map((post, i) => (
                <div key={i} className="rounded-xl border border-gray-200 bg-gray-50/50 p-3.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-gray-500">
                    <span>
                      Post {i + 1} · {post.length}/280 chars
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="button-secondary text-xs"
                      onClick={() => copyText(post, `Thread post ${i + 1}`)}
                    >
                      <Copy className="size-3" /> Copy
                    </Button>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-gray-800">{post}</p>
                </div>
              ))}
            </div>
          )}

          {tab === 'single' && (
            <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50/50 p-4">
              <div className="flex items-center justify-between gap-2 text-xs text-gray-500">
                <span>{kit.xSingle.length}/280 characters</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="button-secondary text-xs"
                  onClick={() => copyText(kit.xSingle, 'Launch post')}
                >
                  <Copy className="size-3" /> Copy post
                </Button>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-gray-800">{kit.xSingle}</p>
            </div>
          )}

          {tab === 'linkedin' && (
            <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50/50 p-4">
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="button-secondary text-xs"
                  onClick={() => copyText(kit.linkedinPost, 'LinkedIn post')}
                >
                  <Copy className="size-3" /> Copy LinkedIn post
                </Button>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-gray-800">
                {kit.linkedinPost}
              </p>
            </div>
          )}

          {tab === 'community' && (
            <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50/50 p-4">
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="button-secondary text-xs"
                  onClick={() => copyText(kit.communityBlurb, 'Community blurb')}
                >
                  <Copy className="size-3" /> Copy Markdown blurb
                </Button>
              </div>
              <pre className="mt-2 whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-gray-800">
                {kit.communityBlurb}
              </pre>
            </div>
          )}

          {tab === 'press' && (
            <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50/50 p-4">
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="button-secondary text-xs"
                  onClick={() => copyText(kit.pressKitMarkdown, 'Press kit Markdown')}
                >
                  <Copy className="size-3" /> Copy Markdown
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="button-secondary text-xs"
                  onClick={downloadMarkdown}
                >
                  <Download className="size-3" /> Download .md
                </Button>
              </div>
              <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-gray-800">
                {kit.pressKitMarkdown}
              </pre>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
