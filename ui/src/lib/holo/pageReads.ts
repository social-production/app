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
/** Counts the openings: one that was left behind has no say over the page that opened after it. */
let openings = 0;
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

/** One opening of a page or a tab. Each of these does nothing once another has opened. */
export interface Opening {
  /** Whether it has all it asked for. */
  still: () => boolean;
  /** It shows. What is still being read (after the longest wait) no longer comes. */
  shown: () => void;
  /** Left before it showed. What it asked for may still come, for its next opening. */
  left: () => void;
  /** Ask again for every kept answer it was given; true when one of them has changed. */
  check: () => Promise<boolean>;
}

/** A page opens: `whenQuiet` is called each time nothing more is being read. */
export function startPage(whenQuiet: () => void): Opening {
  const mine = ++openings;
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
  const current = (): boolean => mine === openings;
  return {
    still: () => current() && still,
    shown: () => void (current() && end(true)),
    left: () => void (current() && end(false)),
    check: async () => current() && checkServed(),
  };
}

function end(without: boolean): void {
  opening = false;
  release();
  clearTimeout(timer);
  if (without && waiting.size > 0) giveUp(new TooLate('too-late'));
  waiting.clear();
}

export const pageStillOpening = (): boolean => opening;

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

async function checkServed(): Promise<boolean> {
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
