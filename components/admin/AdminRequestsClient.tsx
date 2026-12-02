'use client';

import { useActionState, useState } from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { NativeSelect } from '@/components/ui/native-select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  adminImportDeliverables,
  adminUpdateDeliverable,
  adminUpdateRequest,
} from '@/lib/actions/fulfillment';
import {
  REQUEST_STATUSES,
  REQUEST_STATUS_LABELS,
  SUBMISSION_STATUSES,
  SUBMISSION_STATUS_LABELS,
} from '@/lib/fulfillment';
import type { DeliverableRow } from '@/components/workspace/DirectoryTracker';

export function AdminRequestControlForm({
  requestId,
  status,
  targetCount,
  adminSummary,
}: {
  requestId: string;
  status: string;
  targetCount: number;
  adminSummary: string;
}) {
  const [state, action, pending] = useActionState(adminUpdateRequest, null);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="requestId" value={requestId} />
      <label className="block text-xs font-medium">
        Campaign status
        <NativeSelect name="status" defaultValue={status} className="mt-1.5">
          {REQUEST_STATUSES.map((s) => (
            <option key={s} value={s}>
              {REQUEST_STATUS_LABELS[s]}
            </option>
          ))}
        </NativeSelect>
      </label>
      <label className="block text-xs font-medium">
        Target directory count
        <Input name="targetCount" type="number" min={0} max={1000} defaultValue={targetCount} className="mt-1.5" />
      </label>
      <label className="block text-xs font-medium">
        Scope / status note visible to maker
        <Textarea name="adminSummary" rows={3} defaultValue={adminSummary} maxLength={2000} className="mt-1.5" />
      </label>
      {state?.error && <p className="text-xs text-red-700">{state.error}</p>}
      {state?.success && <p className="text-xs text-emerald-700">{state.success}</p>}
      <Button type="submit" size="sm" className="w-full" disabled={pending}>
        {pending ? 'Saving…' : 'Save request status'}
      </Button>
    </form>
  );
}

export function AdminBulkImportForm({ requestId }: { requestId: string }) {
  const [state, action, pending] = useActionState(adminImportDeliverables, null);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="requestId" value={requestId} />
      <p className="text-xs text-muted-foreground">
        Paste one directory per line: <code>Name, https://directory.url, status, https://live-url</code>
      </p>
      <Textarea
        name="bulkLines"
        rows={5}
        placeholder={'G2, https://www.g2.com, submitted\nSourceForge, https://sourceforge.net, live, https://sourceforge.net/projects/acme'}
      />
      {state?.error && <p className="text-xs text-red-700">{state.error}</p>}
      {state?.success && <p className="text-xs text-emerald-700">{state.success}</p>}
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? 'Importing…' : 'Import deliverables'}
      </Button>
    </form>
  );
}

export function AdminDeliverablesTable({
  requestId,
  rows: initialRows,
}: {
  requestId: string;
  rows: DeliverableRow[];
}) {
  const [rows, setRows] = useState(initialRows);
  const [busyId, setBusyId] = useState('');

  async function verifyRow(id: string) {
    setBusyId(id);
    try {
      const response = await fetch(`/api/deliverables/${encodeURIComponent(id)}/verify`, { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Verification failed.');
      if (data.blocked) {
        toast.info(data.error);
        return;
      }
      setRows((prev) =>
        prev.map((r) =>
          r.id === id
            ? {
                ...r,
                linkFound: Boolean(data.found),
                linkFollowed: Boolean(data.followed),
                verifiedAt: String(data.verifiedAt || new Date().toISOString()),
                status: data.found && ['queued', 'submitted'].includes(r.status) ? 'live' : r.status,
              }
            : r,
        ),
      );
      toast.success(data.followed ? 'Dofollow link verified' : 'Link checked');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setBusyId('');
    }
  }

  if (!rows.length) {
    return (
      <p className="p-5 text-xs text-muted-foreground">
        No deliverables imported yet. Use the bulk importer above to populate target directories.
      </p>
    );
  }

  return (
    <div className="admin-record-table overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-5">Directory</TableHead>
            <TableHead>Status &amp; live URL</TableHead>
            <TableHead className="pr-5">Verify</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="pl-5">
                <a
                  href={r.directoryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium hover:underline"
                >
                  {r.directoryName}
                  <ExternalLink className="size-3 text-muted-foreground" />
                </a>
              </TableCell>
              <TableCell>
                <form action={adminUpdateDeliverable} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="requestId" value={requestId} />
                  <NativeSelect name="status" defaultValue={r.status} className="h-8 text-xs">
                    {SUBMISSION_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {SUBMISSION_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </NativeSelect>
                  <Input
                    name="liveUrl"
                    type="url"
                    defaultValue={r.liveUrl ?? ''}
                    placeholder="https://live-listing-url"
                    className="h-8 min-w-52 flex-1 text-xs"
                  />
                  <Button type="submit" size="sm" variant="outline" className="h-8 text-xs">
                    Save
                  </Button>
                </form>
              </TableCell>
              <TableCell className="pr-5 text-xs">
                {r.liveUrl ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs"
                    disabled={busyId === r.id}
                    onClick={() => verifyRow(r.id)}
                  >
                    <RefreshCw className={`size-3 ${busyId === r.id ? 'animate-spin' : ''}`} />
                    {r.verifiedAt ? (r.linkFollowed ? 'Dofollow ✓' : r.linkFound ? 'Nofollow' : 'No link') : 'Verify'}
                  </Button>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
