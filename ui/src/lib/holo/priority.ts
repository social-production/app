/**
 * The page you opened goes first (owner, 2026-12-22: "14 seconds is way too long"; ADR 0161).
 * Background refreshes (the bell, unread chats, the right rail) run a few projects at a
 * time between them, and start none while a page is loading.
 *
 * Holding back only the next project isn't enough: three projects under way had dozens of reads
 * on the server when a page opened, all ahead of its own. So each background read also waits
 * its turn, a few at once, and fewer while a page loads. A page holds the tasks back for 15 s
 * at most. A read about the space on the open page never waits, whoever asked for it first.
 */
const BACKGROUND_LIMIT = 3;
const READ_LIMIT = 8;
/** While a page loads, the reads of tasks already under way go on, a few at a time: the page may be
 * waiting for one of the same (ADR 0205: it did, for its whole 20 s). */
const READ_LIMIT_HELD = 2;
const HOLD_MAX_MS = 15_000;

let holding = 0;
let running = 0;
let reads = 0;
let waiting: (() => void)[] = [];

/** The space on the open page, by network seed. */
let openSeed: string | undefined;
/** Spaces a background task is reading, and how many tasks. */
const background = new Map<string, number>();

function wake(): void {
  const all = waiting;
  waiting = [];
  for (const go of all) go();
}

const nextChange = (): Promise<void> => new Promise<void>((go) => waiting.push(go));

/** Run a background task when the page isn't loading and a slot is free. */
export async function inBackground<R>(task: () => Promise<R>): Promise<R> {
  while (holding > 0 || running >= BACKGROUND_LIMIT) await nextChange();
  running++;
  try {
    return await task();
  } finally {
    running--;
    wake();
  }
}

/** Run the part of a background task that reads the space or chat `seed` names: its reads take
 * turns (`inTurn`) unless that space is on the open page. */
export async function readingBehind<R>(seed: string, task: () => Promise<R>): Promise<R> {
  background.set(seed, (background.get(seed) ?? 0) + 1);
  try {
    return await task();
  } finally {
    const left = (background.get(seed) ?? 1) - 1;
    if (left > 0) background.set(seed, left);
    else background.delete(seed);
    wake();
  }
}

/** Spaces the page being opened reads itself, beside the one it is about (a list's). */
const wanted = new Set<string>();

export function wantNow(seeds: string[]): void {
  for (const seed of seeds) wanted.add(seed);
  wake();
}
/** Another page opens. */
export const wantNothing = (): void => wanted.clear();

/** Whether only a background task is reading `seed`. */
export const isBehind = (seed: string | undefined): boolean =>
  !!seed && seed !== openSeed && !wanted.has(seed) && background.has(seed);

/** Send a read about `seed`: at once, unless only a background task is reading that space. */
export async function inTurn<R>(seed: string | undefined, read: () => Promise<R>): Promise<R> {
  const behind = (): boolean => isBehind(seed);
  while (behind() && reads >= (holding > 0 ? READ_LIMIT_HELD : READ_LIMIT)) await nextChange();
  if (!behind()) return read();
  reads++;
  try {
    return await read();
  } finally {
    reads--;
    wake();
  }
}

/** No background read starts until the returned function runs (once a page is whole). */
export function holdBack(): () => void {
  holding++;
  let held = true;
  return () => {
    if (!held) return;
    held = false;
    holding--;
    wake();
  };
}

/**
 * Load a page: background work waits until it's read (or 15 s have passed). `seed` names the
 * space on it. Until the next page says otherwise its reads never wait. Only the page's own
 * space belongs in `task`: a read of another one the bell is on would wait for the hold to end.
 */
export async function inForeground<R>(task: () => Promise<R>, seed?: Promise<string>): Promise<R> {
  const release = holdBack();
  const timer = setTimeout(release, HOLD_MAX_MS);
  seed?.then(
    (found) => {
      openSeed = found;
      wake();
    },
    () => undefined, // The task reports what went wrong.
  );
  try {
    return await task();
  } finally {
    clearTimeout(timer);
    release();
  }
}
