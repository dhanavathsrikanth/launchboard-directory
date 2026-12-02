'use client';
import { Button } from '@/components/ui/button';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { Icon } from './Icons';
import { weekPath, type Week } from '@/lib/weeks';

export function WeekTabs({
  weeks,
  current,
  label,
}: {
  weeks: Week[];
  current: Week;
  label: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);

  // Bring the active week into view only when it is not already visible.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const active = track.querySelector<HTMLElement>('[data-active="true"]');
    if (!active) return;
    const trackLeft = track.scrollLeft;
    const trackRight = trackLeft + track.clientWidth;
    const elLeft = active.offsetLeft;
    const elRight = elLeft + active.clientWidth;
    if (elLeft >= trackLeft && elRight <= trackRight) return;
    track.scrollTo({
      left: Math.max(0, elLeft - track.clientWidth / 2 + active.clientWidth / 2),
      behavior: 'smooth',
    });
  }, [current.year, current.week]);

  const nudge = (dir: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: dir * Math.round(track.clientWidth * 0.7), behavior: 'smooth' });
  };

  return (
    <div className="relative border-y border-dashed border-gray-200 bg-gray-50/85 backdrop-blur">
      <div className="flex items-center gap-1 px-1 py-2">
        <Button
          variant="ghost"
          size="icon-sm"
          type="button"
          onClick={() => nudge(-1)}
          aria-label="Earlier weeks"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-900"
        >
          <Icon name="chevronLeft" className="h-4 w-4" />
        </Button>

        <div ref={trackRef} className="no-scrollbar flex flex-1 items-center gap-1 overflow-x-auto">
          {weeks.map((week) => {
            const active = week.year === current.year && week.week === current.week;
            return (
              <Link
                key={`${week.year}-${week.week}`}
                href={weekPath(week)}
                data-active={active}
                aria-current={active ? 'page' : undefined}
                className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-gray-900 text-white shadow-[0_1px_2px_rgba(0,0,0,0.12)]'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                Week {week.week}
              </Link>
            );
          })}
        </div>

        <Button
          variant="ghost"
          size="icon-sm"
          type="button"
          onClick={() => nudge(1)}
          aria-label="Later weeks"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-900"
        >
          <Icon name="chevronRight" className="h-4 w-4" />
        </Button>
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}
