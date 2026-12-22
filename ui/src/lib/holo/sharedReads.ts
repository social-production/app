/**
 * The same read asked twice at once is sent once, and a recent answer is reused for a few
 * seconds. The bell, unread chats and the right rail each read every project you're in; for
 * someone in dozens of projects that was ~9 calls a second on their server, each waiting
 * 10–30 s behind the others (traced 2026-12-21). Any other call on the cell (a write, or a
 * read not listed here) forgets what was kept for it, so your own changes show at once.
 */
const KEEP_MS: Record<string, number> = {
  get_project: 10_000,
  list_activities: 10_000,
  list_proposals: 10_000,
  list_plans: 10_000,
  moderation: 10_000,
  asset_decisions: 10_000,
  link_sides: 10_000,
  software: 10_000,
  plan_lead_changes: 10_000,
  // Chat is live: only calls in flight together are shared.
  list_messages: 0,
  read_at: 0,
};

/** Reads that change nothing, so they leave the kept answers alone. */
const HARMLESS = new Set([
  'inbox',
  'my_spaces',
  'my_agent',
  'get_listing',
  'my_signals',
  'post_media',
  'batch_decisions',
  'get_chunk',
  'scope_image',
  'get_standing',
  'follow_view',
  'get_profile',
  'my_loans',
  'space_loans',
  'loan_flags',
  'privacy_of',
  // Many spaces' reads at once (glance.ts): it primes the answers below itself.
  'glance',
]);

interface Kept {
  at: number;
  answer: Promise<unknown>;
  /** A glance's answer (glance.ts): good until then, and only once for live reads. */
  until?: number;
}

/** How long a glance's answers are kept for the reads that follow it. */
const PRIMED_MS = 10_000;
const kept = new Map<string, Map<string, Kept>>();

export async function sharedRead<T>(
  cellKey: string,
  /** `zome.fn`. */
  fn: string,
  payload: unknown,
  call: () => Promise<T>,
): Promise<T> {
  const name = fn.slice(fn.indexOf('.') + 1);
  const keep = KEEP_MS[name];
  if (keep === undefined) {
    if (!HARMLESS.has(name)) kept.delete(cellKey);
    return call();
  }
  let reads = kept.get(cellKey);
  if (!reads) kept.set(cellKey, (reads = new Map()));
  const key = `${fn} ${JSON.stringify(payload, bytesAsText)}`;
  const found = reads.get(key);
  if (found?.until !== undefined) {
    if (Date.now() < found.until) {
      if (keep === 0) reads.delete(key);
      return found.answer as Promise<T>;
    }
  } else if (found && (found.at === 0 || Date.now() - found.at < keep)) {
    return found.answer as Promise<T>;
  }
  const entry: Kept = { at: 0, answer: call() };
  reads.set(key, entry);
  const mine = reads;
  entry.answer.then(
    () => {
      if (keep > 0) entry.at = Date.now();
      else if (mine.get(key) === entry) mine.delete(key);
    },
    () => {
      if (mine.get(key) === entry) mine.delete(key);
    },
  );
  return entry.answer as Promise<T>;
}

/**
 * Before a glance (glance.ts): returns how to keep its answers, as if each had just been read.
 * If something was written on the cell meanwhile, the answers may predate it and are dropped.
 */
export function primer(cellKey: string) {
  let reads = kept.get(cellKey);
  if (!reads) kept.set(cellKey, (reads = new Map()));
  const mine = reads;
  return (fn: string, payload: unknown, answer: unknown): void => {
    if (kept.get(cellKey) !== mine) return;
    const now = Date.now();
    mine.set(`${fn} ${JSON.stringify(payload, bytesAsText)}`, {
      at: now,
      answer: Promise.resolve(answer),
      until: now + PRIMED_MS,
    });
  };
}

/** Signed out or switched account: nothing kept carries over. */
export function forgetSharedReads(): void {
  kept.clear();
}

function bytesAsText(_key: string, value: unknown): unknown {
  return value instanceof Uint8Array ? Array.from(value).join('.') : value;
}
