import { requireAdmin } from '@/lib/admin-data';
import { sql } from '@/lib/db';
import { getCuratedDigest } from '@/lib/newsletter';
import { getCurrentUser } from '@/lib/auth/session';
import { AdminHeading, AdminSectionHeading, AdminStat } from '@/components/admin/AdminUI';
import { AdminNewsletterControl } from '@/components/admin/AdminNewsletterControl';
import { Card } from '@/components/ui/card';
import { Mail, Users, Calendar, TrendingUp } from 'lucide-react';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Curated Newsletters — Admin' };

export default async function AdminNewsletterPage() {
  await requireAdmin('/admin/newsletter');
  const user = await getCurrentUser();

  const [subscribersCount, weeklyDigest, dailyDigest] = await Promise.all([
    sql`select count(*)::int as count from subscribers`,
    getCuratedDigest('weekly'),
    getCuratedDigest('daily'),
  ]);

  const totalSubs = Number(subscribersCount[0]?.count ?? 0);

  return (
    <>
      <AdminHeading
        eyebrow="Community & Growth"
        title="Curated Newsletters"
        description="Review and trigger daily drops and weekly digests to your subscribers."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <AdminStat
          label="Active Subscribers"
          value={totalSubs}
          icon={Users}
          tone="green"
          description="Subscribers ready to receive digests"
        />
        <AdminStat
          label="Weekly Edition Ready"
          value={weeklyDigest.products.length + (weeklyDigest.spotlight ? 1 : 0)}
          icon={Calendar}
          tone="neutral"
          description={weeklyDigest.periodLabel}
        />
        <AdminStat
          label="Daily Drops Candidates"
          value={dailyDigest.products.length}
          icon={TrendingUp}
          tone="neutral"
          description={dailyDigest.periodLabel}
        />
      </div>

      <Card className="p-6">
        <AdminSectionHeading
          title="Dispatch Actions"
          description="Send a test preview to your email or broadcast the queued issue to all subscribers."
        />
        <div className="mt-4">
          <AdminNewsletterControl adminEmail={user?.email || 'admin@launchboard.dev'} />
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Weekly Digest Preview */}
        <Card className="p-6">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h3 className="text-base font-semibold text-foreground">Weekly Digest Preview</h3>
              <p className="text-xs text-muted-foreground">{weeklyDigest.periodLabel}</p>
            </div>
            <a
              href="/api/internal/newsletter?frequency=weekly&format=html"
              target="_blank"
              rel="noreferrer"
              className="text-xs text-blue-600 underline"
            >
              Open HTML Preview ↗
            </a>
          </div>

          {weeklyDigest.spotlight && (
            <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50/50 p-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">★ Spotlight</span>
              <p className="mt-1 font-semibold text-sm">{weeklyDigest.spotlight.name}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{weeklyDigest.spotlight.tagline}</p>
              <p className="text-[11px] font-mono text-blue-600 mt-2">▲ {weeklyDigest.spotlight.upvotes} upvotes</p>
            </div>
          )}

          <div className="mt-4 divide-y divide-border">
            {weeklyDigest.products.map((p, idx) => (
              <div key={p.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-semibold text-foreground">#{idx + 2} {p.name}</span>
                  <p className="text-muted-foreground line-clamp-1">{p.tagline}</p>
                </div>
                <span className="font-mono text-muted-foreground ml-3">▲ {p.upvotes}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Daily Drop Preview */}
        <Card className="p-6">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h3 className="text-base font-semibold text-foreground">Daily Drop Preview</h3>
              <p className="text-xs text-muted-foreground">{dailyDigest.periodLabel}</p>
            </div>
            <a
              href="/api/internal/newsletter?frequency=daily&format=html"
              target="_blank"
              rel="noreferrer"
              className="text-xs text-blue-600 underline"
            >
              Open HTML Preview ↗
            </a>
          </div>

          <div className="mt-4 divide-y divide-border">
            {dailyDigest.products.map((p, idx) => (
              <div key={p.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-semibold text-foreground">#{idx + 1} {p.name}</span>
                  <p className="text-muted-foreground line-clamp-1">{p.tagline}</p>
                </div>
                <span className="font-mono text-muted-foreground ml-3">▲ {p.upvotes}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
