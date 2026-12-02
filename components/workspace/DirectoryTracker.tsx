'use client';

import { useActionState, useState } from 'react';
import { CheckCircle2, Download, ExternalLink, Plus, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  addDiyDeliverable,
  deleteDiyDeliverable,
  seedDiyChecklist,
  updateDiyDeliverable,
} from '@/lib/actions/fulfillment';
import {
  deliverablesToCsv,
  fulfillmentProgress,
  SUBMISSION_STATUSES,
  SUBMISSION_STATUS_LABELS,
  type SubmissionStatus,
} from '@/lib/fulfillment';

export interface DeliverableRow {
  id: string;
  requestId: string | null;
  productId: string | null;
  directorySlug: string | null;
  directoryName: string;
  directoryUrl: string;
  referenceDr: number | null;
  status: string;
  liveUrl: string | null;
  linkFound: boolean | null;
  linkFollowed: boolean | null;
  verifiedAt: string | null;
  note: string;
}

function VerificationCell({
  row,
  onVerified,
}: {
  row: DeliverableRow;
  onVerified: (
    id: string,
    patch: Partial<Pick<DeliverableRow, 'linkFound' | 'linkFollowed' | 'verifiedAt' | 'status'>>,
  ) => void;
}) {
  const [busy, setBusy] = useState(false);

  async function verify() {
    setBusy(true);
    try {
      const response = await fetch(`/api/deliverables/${encodeURIComponent(row.id)}/verify`, {
        method: 'POST',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not verify listing.');
      if (data.blocked) {
        toast.info(data.error || 'Directory blocked automated checks; confirm manually.');
        return;
      }
      onVerified(row.id, {
        linkFound: Boolean(data.found),
        linkFollowed: Boolean(data.followed),
        verifiedAt: String(data.verifiedAt || new Date().toISOString()),
        status: data.found && ['queued', 'submitted'].includes(row.status) ? 'live' : row.status,
      });
      toast.success(
        data.followed
          ? 'Verified: live dofollow link confirmed'
          : data.found
            ? 'Verified: link found (nofollow or restricted)'
            : 'Listing checked: return link not found yet',
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1.5">
      {row.verifiedAt ? (
        <span className="text-[11px] font-medium">
          {row.linkFollowed ? (
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <ShieldCheck className="size-3.5" /> Dofollow verified
            </span>
          ) : row.linkFound ? (
            <span className="text-amber-700">Link found (nofollow)</span>
          ) : (
            <span className="text-rose-700">No link detected</span>
          )}
        </span>
      ) : (
        <span className="text-[11px] text-gray-400">Not checked</span>
      )}
      {row.liveUrl && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="button-secondary h-7 px-2 text-[11px]"
          onClick={verify}
          disabled={busy}
        >
          <RefreshCw className={`size-3 ${busy ? 'animate-spin' : ''}`} />
          {busy ? 'Checking…' : row.verifiedAt ? 'Re-verify' : 'Verify link'}
        </Button>
      )}
    </div>
  );
}

export function DirectoryTracker({
  title,
  description,
  rows: initialRows,
  products,
  selectedProductId,
  targetCount = 0,
  editable = false,
  exportName = 'launchboard-directory-proof.csv',
}: {
  title: string;
  description: string;
  rows: DeliverableRow[];
  products: { id: string; name: string }[];
  selectedProductId?: string;
  targetCount?: number;
  editable?: boolean;
  exportName?: string;
}) {
  const [rows, setRows] = useState<DeliverableRow[]>(initialRows);
  const [addState, addAction, addPending] = useActionState(addDiyDeliverable, null);
  const [diyProduct, setDiyProduct] = useState(selectedProductId || products[0]?.id || '');

  const progress = fulfillmentProgress(rows, targetCount);

  function handleVerified(
    id: string,
    patch: Partial<Pick<DeliverableRow, 'linkFound' | 'linkFollowed' | 'verifiedAt' | 'status'>>,
  ) {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  function exportCsv() {
    const csv = deliverablesToCsv(rows);
    const href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = href;
    a.download = exportName;
    a.click();
    URL.revokeObjectURL(href);
  }

  return (
    <div className="workspace-inset space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-gray-200 bg-gray-50/60 p-4">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
          <p className="mt-1 text-xs text-gray-600">{description}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-gray-700">
            <span>
              <strong>{progress.live}</strong> / {progress.total} live ({progress.percent}%)
            </span>
            <span>·</span>
            <span>
              <strong>{progress.submitted}</strong> submitted
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <CheckCircle2 className="size-3.5" />
              <strong>{progress.verifiedDofollow}</strong> verified dofollow
            </span>
          </div>
          <div className="mt-2 h-2 w-64 max-w-full overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full rounded-full bg-teal-600 transition-all"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="button-secondary"
          disabled={!rows.length}
          onClick={exportCsv}
        >
          <Download className="size-3.5" /> Export proof CSV
        </Button>
      </div>

      {editable && products.length > 0 && (
        <div className="grid gap-4 rounded-xl border border-gray-200 p-4 lg:grid-cols-2">
          <form action={seedDiyChecklist} className="flex flex-wrap items-end gap-2.5">
            <label className="min-w-44 flex-1 text-xs text-gray-700">
              Product to track
              <NativeSelect
                name="productId"
                value={diyProduct}
                onChange={(e) => setDiyProduct(e.target.value)}
                className="mt-1"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </NativeSelect>
            </label>
            <Button type="submit" variant="outline" className="button-secondary">
              <Plus className="size-3.5" /> Load 17 curated directories
            </Button>
          </form>

          <form action={addAction} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="productId" value={diyProduct} />
            <label className="min-w-36 flex-1 text-xs text-gray-700">
              Custom directory name
              <Input name="directoryName" placeholder="e.g. BetaList" required className="mt-1" />
            </label>
            <label className="min-w-44 flex-1 text-xs text-gray-700">
              Directory URL
              <Input name="directoryUrl" type="url" placeholder="https://betalist.com" required className="mt-1" />
            </label>
            <Button type="submit" className="button-primary" disabled={addPending}>
              {addPending ? 'Adding…' : 'Add directory'}
            </Button>
            {addState?.error && <p className="w-full text-xs text-red-700">{addState.error}</p>}
            {addState?.success && <p className="w-full text-xs text-emerald-700">{addState.success}</p>}
          </form>
        </div>
      )}

      {rows.length ? (
        <div className="table-scroll m-0!">
          <Table className="data-table">
            <TableHeader>
              <TableRow>
                <TableHead>Directory</TableHead>
                <TableHead>Ref. DR</TableHead>
                <TableHead>Status &amp; live URL</TableHead>
                <TableHead>Link proof</TableHead>
                {editable && <TableHead><span className="sr-only">Actions</span></TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <a
                      href={row.directoryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-gray-900 hover:underline"
                    >
                      {row.directoryName}
                      <ExternalLink className="size-3 text-gray-400" />
                    </a>
                    {row.note && <small className="mt-0.5 block text-gray-500">{row.note}</small>}
                  </TableCell>
                  <TableCell className="tabular-nums text-xs text-gray-600">
                    {row.referenceDr ?? '—'}
                  </TableCell>
                  <TableCell>
                    {editable ? (
                      <form action={updateDiyDeliverable} className="flex flex-wrap items-center gap-2">
                        <input type="hidden" name="id" value={row.id} />
                        <NativeSelect
                          name="status"
                          defaultValue={row.status}
                          aria-label={`Status for ${row.directoryName}`}
                          className="h-8 text-xs"
                        >
                          {SUBMISSION_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {SUBMISSION_STATUS_LABELS[st]}
                            </option>
                          ))}
                        </NativeSelect>
                        <Input
                          name="liveUrl"
                          type="url"
                          defaultValue={row.liveUrl ?? ''}
                          placeholder="https://directory.com/your-listing"
                          className="h-8 min-w-48 flex-1 text-xs"
                        />
                        <Button type="submit" size="sm" variant="outline" className="button-secondary h-8 text-xs">
                          Save
                        </Button>
                      </form>
                    ) : (
                      <div className="space-y-1">
                        <Badge variant="outline" className="text-[11px] capitalize">
                          {SUBMISSION_STATUS_LABELS[row.status as SubmissionStatus] ?? row.status}
                        </Badge>
                        {row.liveUrl ? (
                          <a
                            href={row.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block max-w-xs truncate text-xs text-teal-700 underline"
                          >
                            {row.liveUrl}
                          </a>
                        ) : (
                          <span className="block text-[11px] text-gray-400">Pending live URL</span>
                        )}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <VerificationCell row={row} onVerified={handleVerified} />
                  </TableCell>
                  {editable && (
                    <TableCell>
                      <form action={deleteDiyDeliverable}>
                        <input type="hidden" name="id" value={row.id} />
                        <Button
                          type="submit"
                          size="icon-sm"
                          variant="ghost"
                          aria-label={`Remove ${row.directoryName}`}
                        >
                          <Trash2 className="size-3.5 text-gray-400" />
                        </Button>
                      </form>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <p className="muted rounded-xl border border-dashed border-gray-200 p-4 text-xs">
          {editable
            ? 'Click "Load 17 curated directories" above or add any directory URL to track your launch submissions and verify live dofollow links.'
            : 'No deliverables have been logged for this request yet. Once our team begins submitting, every target directory and live URL appears here.'}
        </p>
      )}
    </div>
  );
}
