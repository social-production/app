import { msg, t } from '#lib/i18n/index.ts';
import { assetState, type AssetItem } from './assets.ts';

/** Filtering and paging the network's asset table (approved mockup "Main", 3 Dec). */

/**
 * The three kinds people see (owner, 23 Dec 2026: "don't make too many divisions, like tools and
 * equipment could be confusing"). Records keep the finer category they were made with.
 */
export type ThingKind = 'tools' | 'materials' | 'space';

export const THING_KINDS: { value: ThingKind; label: string }[] = [
  { value: 'tools', label: msg('Tools') },
  { value: 'materials', label: msg('Supplies') },
  { value: 'space', label: msg('Spaces') },
];

/** Equipment and vehicles are tools; food, seedlings and anything else are supplies. */
export function kindOfThing(category: string): ThingKind {
  if (category === 'space') return 'space';
  return ['tools', 'equipment', 'vehicle'].includes(category) ? 'tools' : 'materials';
}

export const thingKindLabel = (category: string): string =>
  t(THING_KINDS.find((k) => k.value === kindOfThing(category))?.label ?? '');

export interface AssetFilter {
  query: string;
  /** A kind, or '' for all. */
  type: ThingKind | '';
  /** An `assetState` tone (`here`, `use`, `bad`, `off`), or '' for any. */
  status: string;
  /** A manager's listing id, or '' for any. */
  manager: string;
}

export const EMPTY_FILTER: AssetFilter = { query: '', type: '', status: '', manager: '' };

type Filterable = AssetItem & { manager?: string };

export function matches(a: Filterable, f: AssetFilter): boolean {
  const q = f.query.trim().toLowerCase();
  if (q && !a.name.toLowerCase().includes(q)) return false;
  if (f.type && kindOfThing(a.category) !== f.type) return false;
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
