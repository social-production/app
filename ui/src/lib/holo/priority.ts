/**
 * The page you opened goes first: background refreshes (the bell, unread chats, the right
 * rail) run at most 3 projects at a time between them, and start none while a page is
 * loading, so its reads don't queue behind theirs on the server (owner, 2026-12-22: "14
 * seconds is way too long"; ADR 0161). A page holds them back for 15 s at most.
 */
const BACKGROUND_LIMIT = 3;
const HOLD_MAX_MS = 15_000;

let holding = 0;
let running = 0;
let waiting: (() => void)[] = [];

function wake(): void {
  const all = waiting;
  waiting = [];
  for (const go of all) go();
}

/** Run a background task when the page isn't loading and a slot is free. */
export async function inBackground<R>(task: () => Promise<R>): Promise<R> {
  while (holding > 0 || running >= BACKGROUND_LIMIT) {
    await new Promise<void>((go) => waiting.push(go));
  }
  running++;
  try {
    return await task();
  } finally {
    running--;
    wake();
  }
}

/** Load a page: background tasks wait until it's read (or 15 s have passed). */
export async function inForeground<R>(task: () => Promise<R>): Promise<R> {
  holding++;
  let held = true;
  const release = (): void => {
    if (!held) return;
    held = false;
    holding--;
    wake();
  };
  const timer = setTimeout(release, HOLD_MAX_MS);
  try {
    return await task();
  } finally {
    clearTimeout(timer);
    release();
  }
}
