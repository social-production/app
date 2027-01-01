/**
 * The last Home feed this device showed, per person and tab (ADR 0176): the app opens on it at once,
 * even after the phone closed it, and catches up quietly. A week at most; gone on sign-out.
 * Each tab has its own: with one for all, a start on another tab than the last one that had loaded
 * began from nothing, and did so again until that tab had loaded once.
 */
const PREFIX = 'feed-copy:';
const MAX_AGE_MS = 7 * 24 * 3_600_000;

const keyOf = (viewer: string, tab: string): string => `${PREFIX}${viewer}:${tab}`;

export function readFeedCopy<T>(viewer: string, tab: string): T | null {
  try {
    // Before 2 Jan 2027 there was one for all tabs.
    const text = localStorage.getItem(keyOf(viewer, tab)) ?? localStorage.getItem(PREFIX + viewer);
    const kept = JSON.parse(text ?? 'null') as {
      at: number;
      feed: T;
    } | null;
    return kept && Date.now() - kept.at <= MAX_AGE_MS ? kept.feed : null;
  } catch {
    return null;
  }
}

export function saveFeedCopy(viewer: string, tab: string, feed: unknown): void {
  try {
    localStorage.removeItem(PREFIX + viewer);
    localStorage.setItem(keyOf(viewer, tab), JSON.stringify({ at: Date.now(), feed }));
  } catch {
    // Full or refused storage: the next start waits for the feed, as before.
  }
}

/** Signed out: no feed stays on the device. */
export function forgetFeedCopies(): void {
  const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
  for (const key of keys) if (key?.startsWith(PREFIX)) localStorage.removeItem(key);
}
