import { csvCell } from './workspace-view';

export const SUBMISSION_STATUSES = [
  'queued',
  'submitted',
  'live',
  'rejected',
  'needs_info',
] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

export const REQUEST_STATUSES = [
  'requested',
  'reviewing',
  'in_progress',
  'completed',
  'cancelled',
] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const SUBMISSION_STATUS_LABELS: Record<SubmissionStatus, string> = {
  queued: 'Queued',
  submitted: 'Submitted',
  live: 'Live',
  rejected: 'Rejected',
  needs_info: 'Needs info',
};

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  requested: 'Requested',
  reviewing: 'Reviewing scope',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const DEFAULT_TARGET_COUNT: Record<string, number> = {
  'directories-starter': 20,
  'directories-pro': 60,
  'directories-premium': 100,
};

export function isSubmissionStatus(value: unknown): value is SubmissionStatus {
  return typeof value === 'string' && (SUBMISSION_STATUSES as readonly string[]).includes(value);
}

export function isRequestStatus(value: unknown): value is RequestStatus {
  return typeof value === 'string' && (REQUEST_STATUSES as readonly string[]).includes(value);
}

export function validHttpUrl(value: string): string | null {
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    return parsed.href.slice(0, 500);
  } catch {
    return null;
  }
}

export interface ParsedDeliverableRow {
  directoryName: string;
  directoryUrl: string;
  status: SubmissionStatus;
  liveUrl: string | null;
}

/**
 * Parses lines formatted as `Directory Name, Directory URL, Status?, Live URL?`
 * (supports comma or pipe separators) for fast admin fulfillment import.
 */
export function parseBulkDeliverables(rawText: string): ParsedDeliverableRow[] {
  const rows: ParsedDeliverableRow[] = [];
  for (const rawLine of rawText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const sep = line.includes('|') ? '|' : ',';
    const parts = line.split(sep).map((p) => p.trim());
    if (parts.length < 2) continue;

    const directoryName = parts[0].slice(0, 100);
    const directoryUrl = validHttpUrl(parts[1]);
    if (!directoryName || !directoryUrl) continue;

    const rawStatus = (parts[2] ?? '').toLowerCase().replace(/\s+/g, '_');
    const status: SubmissionStatus = isSubmissionStatus(rawStatus) ? rawStatus : 'queued';
    const liveUrl = parts[3] ? validHttpUrl(parts[3]) : null;

    rows.push({
      directoryName,
      directoryUrl,
      status: liveUrl && status === 'queued' ? 'live' : status,
      liveUrl,
    });
    if (rows.length >= 150) break;
  }
  return rows;
}

export interface FulfillmentProgress {
  total: number;
  live: number;
  submitted: number;
  queued: number;
  verifiedDofollow: number;
  percent: number;
}

export function fulfillmentProgress(
  rows: { status: string; linkFollowed?: boolean | null }[],
  targetOverride = 0,
): FulfillmentProgress {
  const total = Math.max(rows.length, targetOverride);
  const live = rows.filter((r) => r.status === 'live').length;
  const submitted = rows.filter((r) => r.status === 'submitted').length;
  const queued = rows.filter((r) => r.status === 'queued').length;
  const verifiedDofollow = rows.filter((r) => r.linkFollowed === true).length;
  const percent = total > 0 ? Math.min(100, Math.round((live / total) * 100)) : 0;
  return { total, live, submitted, queued, verifiedDofollow, percent };
}

export interface DeliverableCsvRow {
  directoryName: string;
  directoryUrl: string;
  referenceDr: number | null;
  status: string;
  liveUrl: string | null;
  linkFound: boolean | null;
  linkFollowed: boolean | null;
  verifiedAt: string | null;
}

export function deliverablesToCsv(rows: DeliverableCsvRow[]): string {
  const header = [
    'Directory',
    'Directory URL',
    'Reference DR (Oct 2026)',
    'Status',
    'Live URL',
    'Link Found',
    'Link Type',
    'Verified At',
  ];
  const lines = [
    header,
    ...rows.map((r) => [
      r.directoryName,
      r.directoryUrl,
      r.referenceDr ?? '',
      r.status,
      r.liveUrl ?? '',
      r.linkFound === null ? 'Not checked' : r.linkFound ? 'Yes' : 'No',
      r.linkFollowed === null ? 'Unknown' : r.linkFollowed ? 'Dofollow' : 'Nofollow/Restricted',
      r.verifiedAt ?? '',
    ]),
  ];
  return lines.map((line) => line.map(csvCell).join(',')).join('\r\n');
}
