export const ADMIN_STATUSES = [
  ['all', 'All products'], ['pending', 'Awaiting review'], ['approved', 'Published'],
  ['changes_requested', 'Changes requested'], ['rejected', 'Rejected'],
] as const;
export type AdminStatus = typeof ADMIN_STATUSES[number][0];
export type AdminSort = 'oldest' | 'newest' | 'name';
export function adminFilters(query: Record<string, string>) {
  const status: AdminStatus = ADMIN_STATUSES.some(([value]) => value === query.status) ? query.status as AdminStatus : 'pending';
  const sort: AdminSort = ['oldest', 'newest', 'name'].includes(query.sort) ? query.sort as AdminSort : status === 'pending' ? 'oldest' : 'newest';
  return { status, sort, search: (query.q ?? '').trim().slice(0, 100), page: Math.max(1, Math.min(10000, Number.parseInt(query.page ?? '1', 10) || 1)) };
}
export function adminDate(value: string | Date) {
  return new Date(value).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}
export function waitingTime(value: string | Date, now = Date.now()) {
  const minutes = Math.max(0, Math.floor((now - new Date(value).getTime()) / 60000));
  if (minutes < 60) return minutes < 1 ? 'Just submitted' : `${minutes}m waiting`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours}h waiting` : `${Math.floor(hours / 24)}d waiting`;
}
export function adminHref(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== '') search.set(key, String(value));
  return `/admin/products${search.size ? '?' + search.toString() : ''}`;
}
