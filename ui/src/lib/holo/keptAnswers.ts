/**
 * What the device was last answered, so a page seen before (or read ahead) opens whole at once
 * (ADR 0205). Everything is kept while the app is open; what is public anyway is also written to
 * the device, for the next start. Never a private space's or a chat's: that is said in private.
 */
import { traced } from './trace.ts';

interface Answer {
  value: unknown;
  at: number;
  /** Bytes, roughly. */
  size: number;
  /** Also on the device. */
  written: boolean;
}

const DB = 'sp-answers';
const STORE = 'answers';
const MOST_BYTES = 40_000_000;
const MOST_WRITTEN = 600;
const MAX_AGE_MS = 7 * 24 * 3_600_000;

const answers = new Map<string, Answer>();
/** Counts the changes to each cell, so an answer from before one is never kept after it. */
const changes = new Map<string, number>();
let bytes = 0;
let owner: string | null = null;
/** Counts whose turn it is on this device: an answer asked for before a sign-out or another
 * account's sign-in is refused after it. */
let turns = 0;
let loading: Promise<void> | undefined;
let loaded = false;
/** The device's storage was read and holds only `owner`'s: before that nothing is added to it. */
let theirs = false;

/** What a read is kept under: the person's cell for its space, what was asked and of what. */
export const answerKey = (cell: string, fn: string, payload: unknown): string =>
  `${cell} ${fn} ${JSON.stringify(payload ?? null, bytesAsText)}`;

export const changesOf = (cell: string): string => `${turns}.${changes.get(cell) ?? 0}`;

export function keptAnswer(key: string): Answer | undefined {
  const kept = answers.get(key);
  if (!kept || Date.now() - kept.at > MAX_AGE_MS) return undefined;
  answers.delete(key); // the ones in use stay longest
  answers.set(key, kept);
  return kept;
}

export function keepAnswer(key: string, value: unknown, written: boolean): void {
  const size = sizeOf(value);
  drop(key);
  answers.set(key, { value, at: Date.now(), size, written });
  bytes += size;
  for (const oldest of answers.keys()) {
    if (bytes <= MOST_BYTES || oldest === key) break;
    drop(oldest);
  }
  if (written && theirs) void write(key, { value, at: Date.now() });
}

function drop(key: string): void {
  bytes -= answers.get(key)?.size ?? 0;
  answers.delete(key);
}

/** Something was written in this cell: what it answered may no longer be so. */
export function forgetAnswers(cell: string): void {
  changes.set(cell, (changes.get(cell) ?? 0) + 1);
  const gone = [...answers.keys()].filter((key) => key.startsWith(`${cell} `));
  gone.forEach(drop);
  if (gone.length > 0) void change((store) => gone.forEach((key) => store.delete(key)));
}

/** Something here was taken down: what `cell` answered isn't written down any more. */
export function dropWritten(cell: string): void {
  const rows = [...answers].filter(([key]) => key.startsWith(`${cell} `));
  for (const [, answer] of rows) answer.written = false;
  if (rows.length > 0) void change((store) => rows.forEach(([key]) => store.delete(key)));
}

/** Signed out: nothing stays, here or on the device. */
export function forgetEveryAnswer(): Promise<void> {
  turns++;
  answers.clear();
  bytes = 0;
  owner = null;
  theirs = false;
  loading = undefined;
  return change((store) => store.clear());
}

/** What this device kept for `person`; anybody else's goes. */
export function loadAnswers(person: string): Promise<void> {
  if (owner !== person) [loading, loaded, theirs] = [undefined, false, false];
  // Somebody else was here since this start: theirs goes from memory too.
  if (owner && owner !== person) [turns, bytes] = [turns + 1, 0, answers.clear()];
  owner = person;
  const turn = turns;
  loading ??= inTime(
    traced('kept answers', () => load(person)).then(() => void (turn === turns && (theirs = true))),
  )
    .catch(() => undefined)
    .finally(() => void (turn === turns && (loaded = true)));
  return loading;
}

/** Still being read from the device's storage: a page waits for it before it asks anyone. */
export const answersLoading = (): Promise<void> | undefined => (loaded ? undefined : loading);

async function load(person: string): Promise<void> {
  const [turn, before] = [turns, new Map(changes)];
  const db = await open();
  const read = db.transaction(STORE).objectStore(STORE);
  const [keys, values] = await Promise.all([asked(read.getAllKeys()), asked(read.getAll())]);
  if (turn !== turns) return;
  const of = keys.indexOf('owner');
  if (values[of] !== person) {
    await change((store) => (store.clear(), store.put(person, 'owner')));
    return;
  }
  const rows = keys.flatMap((key, i) => (key === 'owner' ? [] : [{ key: String(key), i }]));
  const at = (i: number): number => (values[i] as { at: number }).at;
  rows.sort((a, b) => at(a.i) - at(b.i));
  const old = rows.slice(0, Math.max(0, rows.length - MOST_WRITTEN));
  if (old.length > 0) void change((store) => old.forEach(({ key }) => store.delete(key)));
  // The storage may answer late: what was written in the meantime makes its answers old.
  const changed = [...changes].filter(([cell, n]) => n !== before.get(cell)).map(([c]) => `${c} `);
  for (const { key, i } of rows.slice(old.length)) {
    if (answers.has(key) || changed.some((cell) => key.startsWith(cell))) continue;
    const { value } = values[i] as { value: unknown };
    const size = sizeOf(value);
    answers.set(key, { value, at: at(i), size, written: true });
    bytes += size;
  }
}

const write = (key: string, row: { value: unknown; at: number }): Promise<void> =>
  change((store) => store.put(row, key));

async function edited(edit: (store: IDBObjectStore) => void): Promise<void> {
  const db = await open();
  const work = db.transaction(STORE, 'readwrite');
  edit(work.objectStore(STORE));
  await new Promise((done) => {
    work.oncomplete = work.onabort = done;
  });
}

async function change(edit: (store: IDBObjectStore) => void): Promise<void> {
  try {
    await inTime(edited(edit));
  } catch {
    // No room or private mode: the page is read again next time.
  }
}

/** WebKit (the app on Linux, Mac and iPhone) can leave its storage's questions unanswered until
 * the next start, opening it or reading it. The first feed after signing up then waited its whole
 * 20 s. */
const STORAGE_MS = 2_000;

/** `task`, or a refusal when the storage is quiet for too long; the task itself goes on. */
function inTime(task: Promise<void>): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<void>((_, reject) => {
    timer = setTimeout(() => reject(new Error('no-storage')), STORAGE_MS);
  });
  return Promise.race([task, late]).finally(() => clearTimeout(timer));
}

let opened: Promise<IDBDatabase> | undefined;
function open(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('no-storage'));
  opened ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('no-storage'));
  });
  return opened;
}

const asked = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('not-read'));
  });

function sizeOf(value: unknown): number {
  if (value instanceof Uint8Array) return value.length;
  if (typeof value === 'string') return value.length + 8;
  if (Array.isArray(value)) return value.reduce((sum: number, v) => sum + sizeOf(v), 16);
  if (value && typeof value === 'object')
    return Object.values(value).reduce((sum: number, v) => sum + sizeOf(v), 32);
  return 8;
}

/** Whether two answers say the same. */
export function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  if (a instanceof Uint8Array || b instanceof Uint8Array)
    return (
      a instanceof Uint8Array &&
      b instanceof Uint8Array &&
      a.length === b.length &&
      a.every((v, i) => v === b[i])
    );
  const [x, y] = [a as Record<string, unknown>, b as Record<string, unknown>];
  const keys = Object.keys(x);
  return keys.length === Object.keys(y).length && keys.every((k) => k in y && same(x[k], y[k]));
}

function bytesAsText(_key: string, value: unknown): unknown {
  return value instanceof Uint8Array ? Array.from(value).join('.') : value;
}
