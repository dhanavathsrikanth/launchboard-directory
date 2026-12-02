import type { Metadata } from 'next';
import {pageMetadata} from '@/lib/seo';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Leaderboard } from '@/components/Leaderboard';
import { WeekResetCountdown } from '@/components/WeekResetCountdown';
import { getCurrentUser } from '@/lib/auth/session';
import { getBoard, getWeekList } from '@/lib/db/queries';
import { SITE } from '@/lib/site';
import { isWeekClosed, shiftWeek, weekLongLabel, weekRange, weekPath, weekStart, type Week } from '@/lib/weeks';

export const dynamic = 'force-dynamic';

function parseParams(year: string, week: string): Week | null {
  const y = Number(year);
  const w = Number(week);
  if (!Number.isInteger(y) || !Number.isInteger(w)) return null;
  if (y < 2020 || y > 2100 || w < 1 || w > 53) return null;
  return { year: y, week: w };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ year: string; week: string }>;
}): Promise<Metadata> {
  const { year, week } = await params;
  const parsed = parseParams(year, week);
  if (!parsed) return { title: 'Week not found' };
  return pageMetadata(`Week ${parsed.week}, ${parsed.year}: product launches`,`Products launched during ${weekLongLabel(parsed)} (${weekRange(parsed)}).`,weekPath(parsed));
}

export default async function WeekPage({
  params,
}: {
  params: Promise<{ year: string; week: string }>;
}) {
  const { year, week } = await params;
  const parsed = parseParams(year, week);
  if (!parsed) notFound();

  const user = await getCurrentUser();
  const [products, weeksDesc] = await Promise.all([
    getBoard(parsed.year, parsed.week, user?.id),
    getWeekList(24),
  ]);

  const weeks = [...weeksDesc].reverse();
  if (!weeks.some((w) => w.year === parsed.year && w.week === parsed.week)) {
    weeks.push(parsed);
    weeks.sort((a, b) => (a.year - b.year) || (a.week - b.week));
  }

  const previous = shiftWeek(parsed, -1);
  const next = shiftWeek(parsed, 1);
  const closed = isWeekClosed(parsed.year, parsed.week);
  const weekEndIso = weekStart(next).toISOString();
  const totalUpvotes = products.reduce((sum, p) => sum + p.upvotes, 0);

  return (
    <div className="pt-6 min-[1180px]:pt-0">
      <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-gray-400">
        <Link href="/" className="transition-colors hover:text-gray-700">
          This week
        </Link>
        <span>/</span>
        <Link href="/week" className="transition-colors hover:text-gray-700">
          Archives
        </Link>
        <span>/</span>
        <span className="text-gray-600">{weekLongLabel(parsed)}</span>
      </nav>

      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
              {weekLongLabel(parsed)}
            </h1>
            <WeekResetCountdown
              targetIso={weekEndIso}
              closed={closed}
              closedClassName="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-gray-100 px-2.5 py-0.5 text-[10px] font-semibold text-gray-600"
              liveClassName="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[10px] font-semibold text-blue-700"
            />
          </div>
          <p className="mt-1 text-sm text-gray-500">
            {weekRange(parsed)} · {products.length} {products.length === 1 ? 'launch' : 'launches'} · {totalUpvotes} votes
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Link
            href={weekPath(previous)}
            className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            ← Week {previous.week}
          </Link>
          <Link
            href="/"
            className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
          >
            Latest
          </Link>
          <Link
            href={weekPath(next)}
            className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            Week {next.week} →
          </Link>
        </div>
      </div>

      <Leaderboard week={parsed} weeks={weeks} products={products} isAuthed={Boolean(user)} />
    </div>
  );
}
