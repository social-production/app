import type { Order } from '#lib/holo/quiet.ts';

/** Spaces read at first: four calls (glance.ts). */
const FIRST = 24;
/** Cards that fill the tallest usual screen. */
export const SCREENFUL = 15;

/** What was read, and since when (µs) nothing is missing from it: 0 when all of it was read. */
export interface Newest<T> {
  found: T[];
  since: number;
}

/**
 * The newest of what many spaces hold, without reading them all (ADR 0210): the ones written to last
 * are read first, until what they gave is newer than anything the others can hold.
 */
export async function newestFirst<T>(
  seeds: string[],
  read: (seeds: string[]) => Promise<T[]>,
  /** When each thing in `found` is from (µs). */
  datesOf: (found: T) => number[],
  order: Promise<Order | null>,
): Promise<Newest<T>> {
  const dated = seeds.length > 2 * FIRST ? (await order)?.(seeds) : null;
  if (!dated) return { found: await read(seeds), since: 0 };
  const found: T[] = [];
  for (let at = 0, step = FIRST; ; step *= 2) {
    const next = dated.slice(at, at + step);
    found.push(...(await read(next.map((d) => d.seed))));
    at += next.length;
    const since = dated[at]?.until ?? 0;
    if (since === 0) return { found, since };
    if (found.flatMap(datesOf).filter((t) => t >= since).length >= SCREENFUL)
      return { found, since };
  }
}
