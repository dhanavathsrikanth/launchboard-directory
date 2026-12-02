'use client';

import { useState, useTransition } from 'react';
import { Mail, CheckCircle2, AlertCircle } from 'lucide-react';
import { subscribe } from '@/lib/actions/workspace';

export function NewsletterSubscribeBox() {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ error?: string; success?: string } | null>(null);
  const [frequency, setFrequency] = useState<'weekly' | 'daily'>('weekly');

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(null);
    const form = new FormData(event.currentTarget);
    form.set('consent', 'on');
    form.set('frequency', frequency);

    startTransition(async () => {
      const res = await subscribe(null, form);
      setStatus(res);
      if (res?.success) {
        (event.target as HTMLFormElement).reset();
      }
    });
  }

  return (
    <div className="rounded-2xl border border-gray-200 bg-gradient-to-b from-gray-50/80 to-white p-6 sm:p-8 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <Mail className="size-4 text-blue-600" /> Subscribe to curated dispatches
          </h3>
          <p className="mt-1 text-xs text-gray-500 max-w-md">
            No spam, no promotional fluff. Just verified indie makers, honest metrics, and top launches.
          </p>
        </div>

        {/* Frequency selector pills */}
        <div className="inline-flex rounded-lg border border-gray-200 bg-gray-100 p-0.5 text-xs font-medium self-start sm:self-center">
          <button
            type="button"
            onClick={() => setFrequency('weekly')}
            className={`rounded-md px-3 py-1.5 transition-all ${
              frequency === 'weekly'
                ? 'bg-white text-gray-900 shadow-2xs font-semibold'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            Weekly Digest (Mondays)
          </button>
          <button
            type="button"
            onClick={() => setFrequency('daily')}
            className={`rounded-md px-3 py-1.5 transition-all ${
              frequency === 'daily'
                ? 'bg-white text-gray-900 shadow-2xs font-semibold'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            Daily Drops
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <input
            name="email"
            type="email"
            required
            placeholder="Enter your email (e.g. founder@domain.com)"
            disabled={isPending}
            className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-600 focus:outline-hidden focus:ring-2 focus:ring-blue-100"
          />
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="button-primary whitespace-nowrap text-sm font-medium py-2.5 px-5 rounded-lg disabled:opacity-50"
        >
          {isPending ? 'Subscribing…' : 'Subscribe Free'}
        </button>
      </form>

      {status?.success && (
        <div className="mt-3 flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-lg p-2.5">
          <CheckCircle2 className="size-4 flex-none" />
          <span>{status.success}</span>
        </div>
      )}

      {status?.error && (
        <div className="mt-3 flex items-center gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-100 rounded-lg p-2.5">
          <AlertCircle className="size-4 flex-none" />
          <span>{status.error}</span>
        </div>
      )}
    </div>
  );
}
