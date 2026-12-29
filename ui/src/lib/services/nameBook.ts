import { rememberedAccount } from '#lib/holo/index.ts';

/**
 * Everyone's name this device has read, so a page says who somebody is at once and only then asks
 * whether that still holds (owner, 29 Dec 2026: "someone" turned into the name). Names are public;
 * who you met isn't, so each account has its own book and signing out burns it.
 */
const KEY = 'sp_names';
/** The people met last stay; about 80 kB. */
const MOST = 1_000;
const WRITE_AFTER_MS = 500;
const GUEST = 'guest';

interface Book {
  whose: string;
  names: Map<string, string>;
}

let book: Book | null = null;
let writing: ReturnType<typeof setTimeout> | undefined;

/** Known before the connection is made, for whoever was signed in here. */
const reader = (): string => rememberedAccount() ?? GUEST;

function open(): Map<string, string> {
  const whose = reader();
  if (book?.whose === whose) return book.names;
  // Someone else signed in: what was still to be written belonged to the one before.
  clearTimeout(writing);
  writing = undefined;
  let names = new Map<string, string>();
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null') as {
      whose: string;
      names: [string, string][];
    } | null;
    if (kept?.whose === whose) names = new Map(kept.names);
  } catch {
    // Nothing usable was kept: names are read again.
  }
  book = { whose, names };
  return names;
}

/** Someone's name as this device last read it. */
export const knownName = (agent: string): string | undefined => open().get(agent);

/** A name just read, or shown on a card. */
export function noteName(agent: string, name: string | null | undefined): void {
  if (!agent || !name) return;
  const names = open();
  const same = names.get(agent) === name;
  names.delete(agent); // met last goes last
  names.set(agent, name);
  if (!same) writing ??= setTimeout(write, WRITE_AFTER_MS);
}

function write(): void {
  writing = undefined;
  if (!book) return;
  try {
    const kept = [...book.names].slice(-MOST);
    localStorage.setItem(KEY, JSON.stringify({ whose: book.whose, names: kept }));
  } catch {
    // Storage refused or full: names are read again at the next start.
  }
}

// Left within that half second (another page, the app closed): written on the way out.
globalThis.addEventListener?.('pagehide', () => {
  clearTimeout(writing);
  if (writing) write();
});

/** Signed out: nothing says whom this account met. A visitor's own book stays. */
export function forgetNames(): void {
  const whose = reader();
  if (book && book.whose !== whose) book = null;
  if (book) return;
  clearTimeout(writing);
  writing = undefined;
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { whose: string } | null;
    if (kept && kept.whose !== whose) localStorage.removeItem(KEY);
  } catch {
    localStorage.removeItem(KEY);
  }
}
