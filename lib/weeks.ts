/**
 * ISO-8601 week helpers. A week is identified by `{ year, week }` where `year`
 * is the ISO week-year (which can differ from the calendar year around New
 * Year) and `week` is 1–53.
 */

export type Week = { year: number; week: number };

export function isoWeek(date: Date): Week {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return { year: d.getUTCFullYear(), week };
}

/** Monday 00:00 UTC of the given ISO week. */
export function weekStart({ year, week }: Week): Date {
  // January 4 always belongs to ISO week 1; January 1 may be in last year.
  const monday = new Date(Date.UTC(year, 0, 4));
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() || 7) - 1) + (week - 1) * 7);
  return monday;
}

export function shiftWeek(week: Week, delta: number): Week {
  const date = weekStart(week);
  date.setUTCDate(date.getUTCDate() + delta * 7);
  return isoWeek(date);
}

export function weekLabel(week: Week): string {
  return `Week ${week.week}`;
}

export function weekLongLabel(week: Week): string {
  return `Week ${week.week}, ${week.year}`;
}

export function weekPath(week: Week): string {
  return `/week/${week.year}/${week.week}`;
}

export function weekKey(week: Week): string {
  return `${week.year}-W${String(week.week).padStart(2, '0')}`;
}

/** Parse `2026-W43`. Accepts lowercase `w` too. */
export function parseWeekKey(key: string): Week | null {
  const match = /^(\d{4})-W(\d{1,2})$/i.exec(key);
  if (!match) return null;
  const week = Number(match[2]);
  if (week < 1 || week > 53) return null;
  return { year: Number(match[1]), week };
}

/** Inclusive date range covered by a week, formatted for humans. */
export function weekRange(week: Week): string {
  const start = weekStart(week);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  const fmt = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  return `${fmt.format(start)} – ${fmt.format(end)}, ${end.getUTCFullYear()}`;
}

export function isWeekClosed(year: number, week: number, now = new Date()): boolean {
  if (!year || !week) return false;
  return weekStart(shiftWeek({ year, week }, 1)).getTime() <= now.getTime();
}
