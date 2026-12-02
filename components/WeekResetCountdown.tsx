'use client';

import { useEffect, useState } from 'react';
import { Clock, CheckCircle2 } from 'lucide-react';

function formatRemaining(ms: number): string {
  if (ms <= 0) return 'Closing soon';
  const totalMinutes = Math.floor(ms / 60_000);
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `Closes in ${days}d ${hours}h UTC`;
  if (hours > 0) return `Closes in ${hours}h ${minutes}m UTC`;
  return `Closes in ${Math.max(1, minutes)}m UTC`;
}

export function WeekResetCountdown({
  targetIso,
  closed,
  closedClassName,
  liveClassName,
}: {
  targetIso: string;
  closed: boolean;
  closedClassName?: string;
  liveClassName?: string;
}) {
  const [label, setLabel] = useState('Closes Monday UTC');

  useEffect(() => {
    if (closed) return;
    const targetMs = Date.parse(targetIso);
    const update = () => setLabel(formatRemaining(targetMs - Date.now()));
    update();
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  }, [targetIso, closed]);

  if (closed) {
    return (
      <span className={closedClassName}>
        <CheckCircle2 size={12} aria-hidden="true" />
        Final results
      </span>
    );
  }

  return (
    <span className={liveClassName}>
      <Clock size={12} aria-hidden="true" />
      {label}
    </span>
  );
}
