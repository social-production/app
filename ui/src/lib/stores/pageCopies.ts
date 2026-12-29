import { isPrivateSeed } from '#lib/domain/projects.ts';

/**
 * The last copy of each project page this device read, per person: opening a project reads
 * its whole governance on the seed (several seconds), so a page you've seen before shows its
 * last copy at once and the fresh read replaces it quietly (owner, 22 Dec: "14 seconds is
 * way too long"). Up to 30 pages, a week at most; gone on sign-out. Never a private space's: what is
 * said there isn't written down in the browser, so its page waits for the read.
 */
const PREFIX = 'project-page:';
const MAX_PAGES = 30;
const MAX_AGE_MS = 7 * 24 * 3_600_000;

const keyOf = (viewer: string, id: string): string => `${PREFIX}${viewer}:${id}`;

export function readPageCopy<T>(viewer: string, id: string): T | null {
  try {
    // One kept before private spaces were left out.
    if (isPrivateSeed(id)) localStorage.removeItem(keyOf(viewer, id));
    const raw = JSON.parse(localStorage.getItem(keyOf(viewer, id)) ?? 'null') as {
      at: number;
      page: T;
    } | null;
    return raw && Date.now() - raw.at <= MAX_AGE_MS ? raw.page : null;
  } catch {
    return null;
  }
}

export function savePageCopy(viewer: string, id: string, page: unknown): void {
  if (isPrivateSeed(id)) return;
  try {
    localStorage.setItem(keyOf(viewer, id), JSON.stringify({ at: Date.now(), page }));
    trim();
  } catch {
    // Full storage: drop the oldest copies and carry on without this one.
    trim(MAX_PAGES / 2);
  }
}

/** Keep only the newest `keep` copies. */
function trim(keep = MAX_PAGES): void {
  const copies: { key: string; at: number }[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(PREFIX)) continue;
    try {
      copies.push({
        key,
        at: (JSON.parse(localStorage.getItem(key) ?? '{}') as { at?: number }).at ?? 0,
      });
    } catch {
      copies.push({ key, at: 0 });
    }
  }
  copies.sort((a, b) => b.at - a.at);
  for (const old of copies.slice(keep)) localStorage.removeItem(old.key);
}

/** Signed out: no page copies stay on the device. */
export function forgetPageCopies(): void {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith(PREFIX)) keys.push(key);
  }
  for (const key of keys) localStorage.removeItem(key);
}
