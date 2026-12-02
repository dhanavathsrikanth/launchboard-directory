'use client';

import { useState, useTransition } from 'react';
import { Send, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  adminEmail: string;
}

export function AdminNewsletterControl({ adminEmail }: Props) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ success?: string; error?: string } | null>(null);

  async function handleSendTest(frequency: 'weekly' | 'daily') {
    setStatus(null);
    startTransition(async () => {
      try {
        const res = await fetch('/api/internal/newsletter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ frequency, testEmail: adminEmail }),
        });
        const data = await res.json();
        if (data.ok) {
          setStatus({ success: `Test ${frequency} email queued for ${adminEmail}. Check the Email Delivery tab to dispatch.` });
        } else {
          setStatus({ error: data.error || 'Failed to queue test email' });
        }
      } catch (err) {
        setStatus({ error: (err as Error).message });
      }
    });
  }

  async function handleBroadcast(frequency: 'weekly' | 'daily') {
    if (!window.confirm(`Are you sure you want to broadcast the ${frequency} digest to ALL subscribers?`)) {
      return;
    }
    setStatus(null);
    startTransition(async () => {
      try {
        const res = await fetch('/api/internal/newsletter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ frequency }),
        });
        const data = await res.json();
        if (data.ok) {
          setStatus({ success: `Successfully enqueued ${data.enqueued} newsletter emails into the outbox!` });
        } else {
          setStatus({ error: data.error || 'Failed to enqueue broadcast' });
        }
      } catch (err) {
        setStatus({ error: (err as Error).message });
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={() => handleSendTest('weekly')}
        >
          <Send className="mr-1.5 size-3.5" /> Send Weekly Test to Me
        </Button>

        <Button
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={() => handleSendTest('daily')}
        >
          <Send className="mr-1.5 size-3.5" /> Send Daily Test to Me
        </Button>

        <Button
          size="sm"
          className="bg-blue-600 hover:bg-blue-700 text-white"
          disabled={isPending}
          onClick={() => handleBroadcast('weekly')}
        >
          Broadcast Weekly Digest
        </Button>

        <Button
          size="sm"
          variant="secondary"
          disabled={isPending}
          onClick={() => handleBroadcast('daily')}
        >
          Broadcast Daily Drop
        </Button>
      </div>

      {status?.success && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
          <CheckCircle2 className="size-4 flex-none" />
          <span>{status.success}</span>
        </div>
      )}

      {status?.error && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <AlertCircle className="size-4 flex-none" />
          <span>{status.error}</span>
        </div>
      )}
    </div>
  );
}
