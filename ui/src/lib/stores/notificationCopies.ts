import type { NotificationItem } from '#lib/domain/notifications.ts';
import { isPrivateSeed } from '#lib/domain/projects.ts';

/**
 * The notifications this device showed last, per person: reading them again takes a look at every
 * space you're in, so the page opens on these and the fresh ones replace them (as the feed does,
 * ADR 0176). A week at most; gone on sign-out. What came from a private chat or a
 * private space isn't written down.
 */
const PREFIX = 'notification-copy:';
const MOST = 60;
const MAX_AGE_MS = 7 * 24 * 3_600_000;

const isPrivate = (n: NotificationItem): boolean =>
  isPrivateSeed(n.seed) || (!!n.target && ('conversation' in n.target || 'space' in n.target));

export function readNotificationCopy(viewer: string): NotificationItem[] {
  try {
    const kept = JSON.parse(localStorage.getItem(PREFIX + viewer) ?? 'null') as {
      at: number;
      items: NotificationItem[];
    } | null;
    return kept && Date.now() - kept.at <= MAX_AGE_MS ? kept.items : [];
  } catch {
    return [];
  }
}

export function saveNotificationCopy(viewer: string, items: NotificationItem[]): void {
  const kept = items.filter((n) => !isPrivate(n)).slice(0, MOST);
  try {
    localStorage.setItem(PREFIX + viewer, JSON.stringify({ at: Date.now(), items: kept }));
  } catch {
    // Full or refused storage: the next start waits for the list, as before.
  }
}

/** Signed out: none stay on the device. */
export function forgetNotificationCopies(): void {
  const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
  for (const key of keys) if (key?.startsWith(PREFIX)) localStorage.removeItem(key);
}
