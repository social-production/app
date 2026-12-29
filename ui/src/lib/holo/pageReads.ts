/**
 * What the page being opened still waits for (ADR 0205). A page shows once all of its first
 * screenful is here, so every read made between its opening and that moment is counted, unless
 * a background task made it (priority.ts). An answer the device kept is given at once, and asked
 * for again after the page has shown (`checkServed`).
 */
import {
  answerKey,
  answersLoading,
  changesOf,
  keepAnswer,
  keptAnswer,
  same,
} from './keptAnswers.ts';
import { holdBack, wantNothing } from './priority.ts';

/** Nothing asked for this long: the page has what it needs. Long enough for one answer to lead
 * to the next question. */
const QUIET_MS = 50;
/** An answer just checked is used by the page's next look at it. */
const JUST_CHECKED_MS = 5_000;

/** Why a read was given up: the page has opened without it. */
export class TooLate extends Error {}

let opening = false;
/** Nothing has been read for a moment. */
let still = false;
const waiting = new Set<object>();
let timer: ReturnType<typeof setTimeout> | undefined;
let quiet: () => void = () => undefined;
let giveUp: (late: TooLate) => void = () => undefined;
/** Lets background tasks go on. */
let release: () => void = () => undefined;
let late: Promise<never> = new Promise(() => undefined);

type Ask = () => Promise<unknown>;
/** Kept answers this page was given. */
const served = new Map<string, Ask>();
const checked = new Map<string, number>();

/** A page opens: `whenQuiet` is called each time nothing more is being read. */
export function startPage(whenQuiet: () => void): void {
  opening = true;
  still = false;
  release();
  release = holdBack();
  wantNothing();
  quiet = whenQuiet;
  waiting.clear();
  served.clear();
  late = new Promise((_, reject) => (giveUp = reject));
  late.catch(() => undefined);
  settle();
}

/** The page shows. What is still being read (after the longest wait) no longer comes. */
export function pageShown(): void {
  opening = false;
  release();
  clearTimeout(timer);
  if (waiting.size > 0) giveUp(new TooLate('request timed out'));
  waiting.clear();
}

export const pageStillOpening = (): boolean => opening;

/** Whether the page being opened has all it asked for. */
export const pageStill = (): boolean => still;

function settle(): void {
  clearTimeout(timer);
  if (opening && waiting.size === 0) timer = setTimeout(() => ((still = true), quiet()), QUIET_MS);
}

/** The page being opened waits for `task`, which fails once the page has shown without it. */
export function pageWaits<T>(task: Promise<T>): Promise<T> {
  if (!opening) return task;
  const one = {};
  waiting.add(one);
  still = false;
  clearTimeout(timer);
  const done = (): void => void (waiting.delete(one) && settle());
  task.then(done, done);
  return Promise.race([task, late]);
}

export interface PageRead {
  /** Whose answer: the cell, with its space. A write there forgets what it answered. */
  cell: string;
  fn: string;
  payload: unknown;
  /** Public, so the device may keep it past this session. */
  open: boolean;
  /** A background task's. */
  behind?: boolean;
}

/** A read that changes nothing, for the page or for a background task. */
export function pageRead<T>(
  { cell, fn, payload, open, behind = false }: PageRead,
  ask: () => Promise<T>,
): Promise<T> {
  const key = answerKey(cell, fn, payload);
  const read = async (): Promise<T> => {
    const before = changesOf(cell);
    const value = await ask();
    if (before === changesOf(cell)) keepAnswer(key, value, open);
    return value;
  };
  if (behind) return read();
  const loading = opening ? answersLoading() : undefined;
  if (loading)
    return pageWaits(loading.then(() => pageRead({ cell, fn, payload, open, behind }, ask)));
  const kept = opening || justChecked(key) ? keptAnswer(key) : undefined;
  if (!kept) return pageWaits(read());
  if (opening && !justChecked(key)) served.set(key, read);
  return Promise.resolve(kept.value as T);
}

const justChecked = (key: string): boolean =>
  Date.now() - (checked.get(key) ?? 0) < JUST_CHECKED_MS;

/** Ask again for every kept answer the page was given; true when one of them has changed. */
export async function checkServed(): Promise<boolean> {
  const asks = [...served];
  served.clear();
  checked.clear();
  const changed = await Promise.all(
    asks.map(async ([key, read]) => {
      const before = keptAnswer(key)?.value;
      try {
        const now = await read();
        checked.set(key, Date.now());
        return !same(before, now);
      } catch {
        return false; // the page keeps what it has
      }
    }),
  );
  const at = Date.now();
  for (const key of checked.keys()) checked.set(key, at);
  return changed.includes(true);
}
