/**
 * The last Home feed this device showed, per person (ADR 0176): the app opens on it at once, even
 * after the phone closed it, and catches up quietly. A week at most; gone on sign-out.
 */
const PREFIX = 'feed-copy:';
const MAX_AGE_MS = 7 * 24 * 3_600_000;

export function readFeedCopy<T>(viewer: string): T | null {
  try {
    const kept = JSON.parse(localStorage.getItem(PREFIX + viewer) ?? 'null') as {
      at: number;
      feed: T;
    } | null;
    return kept && Date.now() - kept.at <= MAX_AGE_MS ? kept.feed : null;
  } catch {
    return null;
  }
}

export function saveFeedCopy(viewer: string, feed: unknown): void {
  try {
    localStorage.setItem(PREFIX + viewer, JSON.stringify({ at: Date.now(), feed }));
  } catch {
    // Full or refused storage: the next start waits for the feed, as before.
  }
}

/** Signed out: no feed stays on the device. */
export function forgetFeedCopies(): void {
  const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
  for (const key of keys) if (key?.startsWith(PREFIX)) localStorage.removeItem(key);
}
