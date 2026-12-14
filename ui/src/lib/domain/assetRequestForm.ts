/** The request sheet's dates and checks (ADR 0136). */
import type { AssetRequestItem } from './assets.ts';

/** "2026-12-09" for `days` from today, in local time. */
export function dayStart(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The local "YYYY-MM-DD" of a moment in milliseconds. */
export function dayOf(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Milliseconds at local midnight of a "YYYY-MM-DD" date (NaN-safe: 0). */
export function fromDay(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  if (!y || !m || !d) return 0;
  return new Date(y, m - 1, d).getTime();
}

/** How many open or agreed requests for these assets overlap the dates. */
export function clashes(
  requests: AssetRequestItem[],
  assets: string[],
  from: number,
  until: number | null,
): number {
  const end = until ?? Number.MAX_SAFE_INTEGER;
  return requests.filter(
    (r) =>
      assets.includes(r.asset) &&
      r.status !== 'rejected' &&
      r.from < end &&
      from < (r.until ?? Number.MAX_SAFE_INTEGER),
  ).length;
}
