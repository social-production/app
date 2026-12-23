import { t } from '#lib/i18n/index.ts';
import { assetState, type AssetItem } from './assets.ts';

/** Filtering and paging the network's asset table (approved mockup "Main", 3 Dec). */

export interface AssetFilter {
  query: string;
  /** A category, or '' for all. */
  type: string;
  /** An `assetState` tone (`here`, `use`, `bad`, `off`), or '' for any. */
  status: string;
  /** A manager's listing id, or '' for any. */
  manager: string;
}

export const EMPTY_FILTER: AssetFilter = { query: '', type: '', status: '', manager: '' };

export const STATUS_FILTERS: { value: string; label: string }[] = [
  { value: '', label: t('Any status') },
  { value: 'here', label: t('Free now') },
  { value: 'use', label: t('In use') },
  { value: 'bad', label: t('Broken?') },
  { value: 'off', label: t('Not available') },
];

type Filterable = AssetItem & { manager?: string };

export function matches(a: Filterable, f: AssetFilter): boolean {
  const q = f.query.trim().toLowerCase();
  if (q && !a.name.toLowerCase().includes(q)) return false;
  if (f.type && a.category !== f.type) return false;
  if (f.manager && a.manager !== f.manager) return false;
  return !f.status || assetState(a).tone === f.status;
}

export const PAGE_SIZE = 10;

/** One page of rows, and "1–10 of 38". */
export function pageOf<T>(rows: T[], page: number): { rows: T[]; from: number; to: number } {
  const last = Math.max(0, Math.ceil(rows.length / PAGE_SIZE) - 1);
  const p = Math.min(Math.max(0, page), last);
  const start = p * PAGE_SIZE;
  const slice = rows.slice(start, start + PAGE_SIZE);
  return { rows: slice, from: slice.length ? start + 1 : 0, to: start + slice.length };
}
