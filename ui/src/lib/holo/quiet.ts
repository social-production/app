/**
 * Which public spaces were written to lately (ADR 0210). Every write marks its space under the
 * hour (ADR 0065), so one small question says which of the many somebody is in have news: the
 * newest are read first, and a background look leaves the quiet ones alone.
 *
 * Only in a browser, whose server keeps all of the commons. An app may keep only its own things and
 * would ask others for every hour.
 */
import type { ActionHash, CellId } from '@holochain/client';

import { callCell } from './connection.ts';
import { keptAnswer } from './keptAnswers.ts';
import { spaceInSeed } from './spaces.ts';

const HOUR_US = 3_600_000_000;
/** How far back spaces are told apart; older ones come last, together. */
const HOURS_BACK = 14 * 24;
/** One look serves the background reads of the same moment. */
const LOOK_MS = 20_000;
/** What isn't written in the space still changes (who may vote): then it is read all the same. */
const REREAD_MS = 15 * 60_000;

/** What only a write in its space changes. Not `read_at`: that is noted in private. */
const TOLD_BY_WRITES = new Set([
  ...['get_project', 'list_proposals', 'asset_decisions', 'list_plans', 'plan_lead_changes'],
  ...['link_sides', 'list_messages', 'list_activities', 'moderation'],
]);

const inBrowser = (): boolean =>
  typeof window !== 'undefined' && !('__TAURI_INTERNALS__' in window);

const thisHour = (): number => Math.floor(Date.now() / 3_600_000);

const nameOf = (space: ActionHash): string => space.join('.');

/** The last of `hours` each space was written to in. */
async function lastHours(commons: CellId, hours: number[]): Promise<Map<string, number>> {
  const lists = await callCell<ActionHash[][]>(commons, 'project', 'active_by_hour', hours);
  const last = new Map<string, number>();
  lists.forEach((spaces, i) => {
    for (const space of spaces) {
      const name = nameOf(space);
      last.set(name, Math.max(last.get(name) ?? 0, hours[i] ?? 0));
    }
  });
  return last;
}

export interface Dated {
  seed: string;
  /** Nothing in it is newer (µs). */
  until: number;
}

/** Puts spaces in order, by when they were last written to. */
export type Order = (seeds: string[]) => Dated[];

/** Asks when each space was last written to; null where that isn't known. It doesn't need to know
 * which spaces first, so it can be asked beside that. */
export async function latestFirst(commons: Promise<CellId>): Promise<Order | null> {
  if (!inBrowser()) return null;
  const now = thisHour();
  // An hour ahead too: clocks differ.
  const hours = Array.from({ length: HOURS_BACK + 1 }, (_, i) => now + 1 - i);
  const last = await commons.then((cell) => lastHours(cell, hours)).catch(() => null);
  if (!last) return null;
  const until = (seed: string): number => {
    const space = spaceInSeed(seed);
    if (!space) return Infinity; // a private one says so only itself
    return ((last.get(nameOf(space)) ?? now - HOURS_BACK) + 1) * HOUR_US;
  };
  return (seeds) =>
    seeds
      .map((seed) => ({ seed, until: until(seed) }))
      .sort((a, b) => (a.until === b.until ? 0 : b.until - a.until));
}

let look: { at: number; busy: Promise<Map<string, number> | null> } | undefined;

/** Something is known to have happened: the next background read asks again. */
export const lookAgain = (): void => void (look = undefined);

function busySpaces(commons: CellId): Promise<Map<string, number> | null> {
  if (!look || Date.now() - look.at > LOOK_MS) {
    const now = thisHour();
    look = { at: Date.now(), busy: lastHours(commons, [now + 1, now, now - 1]).catch(() => null) };
  }
  return look.busy;
}

/** A background read in `cell`, about the space `seed` names: what was answered last (kept under `key`) when
 * nothing was written there since, else what `read` answers. */
export async function unlessQuiet<T>(
  cell: CellId,
  seed: string | undefined,
  fn: string,
  key: string,
  read: () => Promise<T>,
): Promise<T> {
  const space = seed ? spaceInSeed(seed) : undefined;
  if (!space || !TOLD_BY_WRITES.has(fn) || !inBrowser() || !recent(key)) return read();
  const busy = await busySpaces(cell);
  if (!busy || busy.has(nameOf(space))) return read();
  // Something of your own may have been written meanwhile, which forgets what was kept.
  const kept = recent(key);
  return kept ? (kept.value as T) : read();
}

function recent(key: string): { value: unknown } | undefined {
  const kept = keptAnswer(key);
  return kept && Date.now() - kept.at < REREAD_MS ? kept : undefined;
}
