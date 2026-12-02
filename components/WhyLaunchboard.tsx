import Link from 'next/link';
import { Globe, Bot, Layers, Mail, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { NewsletterSubscribeBox } from './NewsletterSubscribeBox';

export function WhyLaunchboard() {
  const benefits = [
    {
      title: 'Permanent Dofollow SEO Backlink',
      description: 'Unlike platforms that bury your links in redirects or rel="nofollow" attributes, every approved Launchboard listing passes authentic link equity directly to your domain.',
      icon: Globe,
      color: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    },
    {
      title: 'AEO & AI Search Readiness',
      description: 'Clean llms.txt endpoints, structured JSON-LD data, and direct Model Context Protocol (MCP) tools ensure ChatGPT Search, Perplexity, and Claude cite your software.',
      icon: Bot,
      color: 'bg-blue-50 text-blue-700 border-blue-100',
    },
    {
      title: 'Automated Competitor Hubs',
      description: 'Your product is automatically indexed into side-by-side comparison pages (/compare/a-vs-b), capturing high-intent search queries from prospective buyers comparing alternatives.',
      icon: Layers,
      color: 'bg-purple-50 text-purple-700 border-purple-100',
    },
    {
      title: 'Curated Newsletter Distribution',
      description: 'Top launches and maker spotlights are sent directly to thousands of founders, engineers, and product enthusiasts in our weekly digests and daily drops.',
      icon: Mail,
      color: 'bg-amber-50 text-amber-700 border-amber-100',
    },
  ];

  return (
    <section className="mt-14 space-y-12 px-4 sm:px-6 pb-12">
      {/* 4 Feature Pillars */}
      <div>
        <div className="text-center max-w-xl mx-auto mb-8">
          <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md">
            Built for Builders
          </span>
          <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-gray-950">
            Why Indie Makers Launch Here
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-gray-500 leading-relaxed">
            A launch shouldn&apos;t be a 24-hour lottery that vanishes the next morning. Launchboard provides permanent search authority, AI discoverability, and ongoing distribution.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {benefits.map((benefit) => {
            const Icon = benefit.icon;
            return (
              <div
                key={benefit.title}
                className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-2xs hover:border-gray-300 transition-colors"
              >
                <span className={`inline-flex items-center justify-center size-9 rounded-xl border ${benefit.color} mb-3.5`}>
                  <Icon className="size-4" />
                </span>
                <h3 className="text-sm font-bold text-gray-900">{benefit.title}</h3>
                <p className="mt-1.5 text-xs text-gray-600 leading-relaxed">{benefit.description}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Newsletter Subscribe Box Banner */}
      <div>
        <NewsletterSubscribeBox />
      </div>

      {/* Final Launch CTA Banner */}
      <div className="rounded-2xl border border-gray-900 bg-gray-950 p-7 sm:p-9 text-white shadow-md relative overflow-hidden">
        <div className="relative z-10 max-w-xl">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950/80 border border-emerald-800 px-2 py-0.5 rounded">
            Next Board Opens Monday
          </span>
          <h3 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl text-white">
            Ready to launch your product?
          </h3>
          <p className="mt-2 text-xs sm:text-sm text-gray-300 leading-relaxed">
            Submit your software today. Get reviewed by our editorial team, collect early feedback, and secure your permanent launch page.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/dashboard/products/new"
              className="button-primary text-xs font-semibold py-2.5 px-5 rounded-xl no-underline! text-white! bg-blue-600 hover:bg-blue-500 shadow-xs inline-flex items-center gap-1.5"
            >
              Submit your launch <ArrowUpRight className="size-3.5" />
            </Link>
            <Link
              href="/about"
              className="text-xs font-medium text-gray-400 hover:text-white transition-colors"
            >
              How editorial review works →
            </Link>
          </div>
        </div>

        <div className="absolute right-0 bottom-0 translate-x-8 translate-y-8 select-none pointer-events-none opacity-10">
          <span className="text-[140px] font-extrabold tracking-tighter text-white">LB</span>
        </div>
      </div>
    </section>
  );
}
