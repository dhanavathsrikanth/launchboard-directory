import Link from 'next/link';
import { Rocket, Sparkles, ArrowRight, Bot, Shield, Globe, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function HeroBanner() {
  return (
    <div className="border-b border-gray-200/80 bg-gradient-to-b from-white via-slate-50/50 to-white px-4 py-6 sm:px-8 sm:py-10">
      <div className="max-w-3xl">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50/80 px-2.5 py-0.5 text-[11px] sm:px-3 sm:py-1 sm:text-xs font-semibold text-blue-700 shadow-2xs">
          <Sparkles className="size-3 sm:size-3.5 text-blue-600" />
          <span>The Launch Directory for Independent Makers</span>
        </div>

        <h1 className="mt-3 sm:mt-4 text-2xl sm:text-4xl font-extrabold tracking-tight text-gray-950 sm:leading-tight">
          Launch your product. <br className="hidden sm:inline" />
          <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent">
            Rank on Google &amp; AI Assistants.
          </span>
        </h1>

        <p className="mt-2 sm:mt-3 text-xs sm:text-base leading-relaxed text-gray-600 max-w-2xl">
          Ship on the weekly board, collect verified community upvotes, and earn a permanent dofollow backlink that Google, ChatGPT, and Perplexity cite.
        </p>

        {/* Action CTAs */}
        <div className="mt-4 sm:mt-6 flex flex-wrap items-center gap-2 sm:gap-3">
          <Button asChild className="rounded-xl px-4 py-2 sm:px-5 sm:py-2.5 text-xs font-semibold shadow-xs">
            <Link href="/dashboard/products/new">
              <Rocket className="size-3.5 mr-1.5" /> Launch your product
            </Link>
          </Button>

          <Button asChild variant="outline" className="rounded-xl px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-medium bg-white">
            <Link href="/compare">
              <Layers className="size-3.5 mr-1.5" /> Compare tools
            </Link>
          </Button>

          <Button asChild variant="ghost" className="rounded-xl px-3 py-2 sm:px-3.5 sm:py-2.5 text-xs font-medium text-gray-600">
            <Link href="/newsletter">
              Weekly Digest <ArrowRight className="size-3.5 ml-1" />
            </Link>
          </Button>
        </div>

        {/* Feature badges row */}
        <div className="mt-5 sm:mt-8 flex flex-wrap sm:grid sm:grid-cols-3 gap-x-4 gap-y-2.5 sm:gap-3 pt-4 sm:pt-6 border-t border-gray-200/60 text-xs text-gray-600">
          <div className="flex items-center gap-2 sm:gap-2.5">
            <span className="grid size-6 sm:size-7 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
              <Globe className="size-3 sm:size-3.5" />
            </span>
            <div>
              <strong className="block text-[11px] sm:text-xs text-gray-900 font-semibold">Direct Dofollow Links</strong>
              <span className="hidden sm:block text-[11px] text-gray-500">Real SEO authority pass-through</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <span className="grid size-6 sm:size-7 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100">
              <Bot className="size-3 sm:size-3.5" />
            </span>
            <div>
              <strong className="block text-[11px] sm:text-xs text-gray-900 font-semibold">AI-Agent Ready</strong>
              <span className="hidden sm:block text-[11px] text-gray-500">Native llms.txt &amp; MCP support</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <span className="grid size-6 sm:size-7 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-600 border border-amber-100">
              <Shield className="size-3 sm:size-3.5" />
            </span>
            <div>
              <strong className="block text-[11px] sm:text-xs text-gray-900 font-semibold">Fair 7-Day Window</strong>
              <span className="hidden sm:block text-[11px] text-gray-500">Weekly board, no 24h timezone bias</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
