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
  // Read with the project page: as a stranger here it would forget the page's other reads.
  funds: 0,
  // Asked by every part of the shell as a page loads: five times at once.
  my_spaces: 0,
};

/** Reads that change nothing, so they leave the kept answers alone. */
const HARMLESS = new Set([
  'inbox',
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
  // Reads whose names don't say so. Each made the open page read everything else again.
  ...['arrived_from', 'bot_review_vote_notices', 'comments_of', 'deactivated_since'],
  ...['declined_invites', 'distribution', 'event_invites', 'find_listing', 'follow_requests'],
  ...['founders', 'fund_payments', 'inventory', 'message_moderation', 'message_photos'],
  ...['message_votes', 'older_messages', 'post_version', 'project_allowance', 'requests'],
  ...['route_of', 'scope_items', 'service_requests', 'takedowns', 'urgent_reports'],
  ...['use_by_check', 'active_by_hour'],
  // Many spaces' reads at once (glance.ts): it primes the answers below itself.
  'glance',
]);

/** Reads by their name, which don't need the second forgetting after a write. A write must
 * never match; a read that doesn't only costs a repeated answer. */
const READS = /^(get|list|my|peer|is|has)_|^(summary|pins)$/;

/** Whether `fn` only reads: what a background task may be made to wait for. */
export const isRead = (fn: string): boolean =>
  fn in KEEP_MS || HARMLESS.has(fn) || fn === 'summary';

/** Whether `fn` certainly changes nothing, so it may be asked twice (askAgain.ts). */
export const changesNothing = (fn: string): boolean => isRead(fn) || READS.test(fn);

interface Kept {
  at: number;
  answer: Promise<unknown>;
  /** A glance's answer (glance.ts): good until then. */
  until?: number;
}

/** How long a glance's answer to a live read (chat) is kept: long enough for the background
 * reads waiting on it, too short for a chat you open to miss a message. */
const LIVE_PRIMED_MS = 2_000;
const kept = new Map<string, Map<string, Kept>>();

const nameOf = (fn: string) => fn.slice(fn.indexOf('.') + 1);
const keyOf = (fn: string, payload: unknown) => `${fn} ${JSON.stringify(payload, bytesAsText)}`;

export async function sharedRead<T>(
  cellKey: string,
  /** `zome.fn`. */
  fn: string,
  payload: unknown,
  call: () => Promise<T>,
): Promise<T> {
  const name = nameOf(fn);
  const keep = KEEP_MS[name];
  if (keep === undefined) {
    if (HARMLESS.has(name)) return call();
    kept.delete(cellKey);
    if (READS.test(name)) return call();
    // A background read that overlaps the write is answered as things were before it, and
    // would hide your own change from the page's next read: forget again once it's written.
    try {
      return await call();
    } finally {
      kept.delete(cellKey);
    }
  }
  let reads = kept.get(cellKey);
  if (!reads) kept.set(cellKey, (reads = new Map()));
  const key = keyOf(fn, payload);
  const found = reads.get(key);
  if (found?.until !== undefined) {
    if (Date.now() < found.until) return found.answer as Promise<T>;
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

/** Whether an answer to `fn` is kept and will be for a moment yet, so a glance can skip it. */
export function stillKept(cellKey: string, fn: string, payload: unknown): boolean {
  const found = kept.get(cellKey)?.get(keyOf(fn, payload));
  if (!found || found.at === 0) return false;
  const until = found.until ?? found.at + (KEEP_MS[nameOf(fn)] ?? 0);
  return until - Date.now() > 1_000;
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
    mine.set(keyOf(fn, payload), {
      at: now,
      answer: Promise.resolve(answer),
      until: now + (KEEP_MS[nameOf(fn)] || LIVE_PRIMED_MS),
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
