'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/** Keeps the active weekly board tab centered inside the horizontally scrollable bar. */
export function WeekTrack({
  className,
  weekKey,
  children,
}: {
  className: string;
  weekKey: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const active = ref.current?.querySelector<HTMLElement>('[aria-current="page"]');
    active?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'auto' });
  }, [weekKey]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
