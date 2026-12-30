/**
 * The right rail's cards and the ones you cleared or opened (web's `dismissedRailItems.ts`).
 * Cleared and seen ids stay in the browser under web's keys, per person; the shell fills
 * `items` and `history` while someone is signed in.
 */
import type { RailItem } from '#lib/domain/activityRail.ts';
import type { CalItem } from '#lib/domain/myCalendar.ts';

export const activityRail = $state<{
  items: RailItem[];
  history: RailItem[];
  /** Your calendar (ADR 0155): sessions in your spaces and your loans. */
  calendar: CalItem[];
  loaded: boolean;
  viewer: string | null;
  /** Ids as lists, so a change is a new value the shell's badge sees. */
  dismissed: string[];
  seen: string[];
}>({ items: [], history: [], calendar: [], loaded: false, viewer: null, dismissed: [], seen: [] });

const dismissedKey = (viewer: string | null): string =>
  viewer ? `dismissed-rail-ids-${viewer}` : 'dismissed-rail-ids';
const seenKey = (viewer: string | null): string =>
  viewer ? `seen-rail-ids-${viewer}` : 'seen-rail-ids';

function readIds(key: string): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((v) => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function saveIds(key: string, ids: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    // Private windows may refuse storage; the marks then last until the page reloads.
  }
}

/**
 * The last rail this device read, per person: a member of many projects waits a minute or more
 * for a fresh one, so the rail and calendar show the last answer at once and the fresh one
 * replaces it (owner's review, 21 Dec). Gone on sign-out; a week old is too old to show.
 */
const cacheKey = (viewer: string): string => `rail-cache-${viewer}`;
const CACHE_MAX_MS = 7 * 24 * 3_600_000;

function readCache(viewer: string): void {
  try {
    const raw = JSON.parse(localStorage.getItem(cacheKey(viewer)) ?? 'null') as {
      at: number;
      items: RailItem[];
      history: RailItem[];
      calendar: CalItem[];
    } | null;
    if (!raw || Date.now() - raw.at > CACHE_MAX_MS) return;
    activityRail.items = raw.items;
    activityRail.history = raw.history;
    activityRail.calendar = raw.calendar;
    activityRail.loaded = true;
  } catch {
    // An unreadable copy is ignored: the fresh read fills the rail.
  }
}

/** Load the marks (and the last rail) of whoever is signed in now. */
export function useRailViewer(viewer: string | null): void {
  activityRail.viewer = viewer;
  activityRail.dismissed = readIds(dismissedKey(viewer));
  activityRail.seen = readIds(seenKey(viewer));
  if (viewer && !activityRail.loaded) readCache(viewer);
}

/** New cards from the shell; cleared ids of cards that are gone are forgotten (web's prune). */
export function setRail(items: RailItem[], history: RailItem[], calendar: CalItem[] = []): void {
  activityRail.items = items;
  activityRail.history = history;
  activityRail.calendar = calendar;
  activityRail.loaded = true;
  if (activityRail.viewer) {
    try {
      const copy = { at: Date.now(), items, history, calendar };
      localStorage.setItem(cacheKey(activityRail.viewer), JSON.stringify(copy));
    } catch {
      // Full or refused storage: the rail still works, it just isn't remembered.
    }
  }
  const kept = activityRail.dismissed.filter((id) => items.some((i) => i.id === id));
  if (kept.length !== activityRail.dismissed.length) setDismissed(kept);
}

/** Signing out forgets every remembered rail on this device. */
export function forgetRailCopies(): void {
  activityRail.viewer = null; // a read still under way isn't kept
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('rail-cache-')) localStorage.removeItem(key);
    }
  } catch {
    // Nothing to forget.
  }
}

export function clearRail(): void {
  activityRail.items = [];
  activityRail.history = [];
  activityRail.calendar = [];
  activityRail.loaded = false;
}

function setDismissed(ids: string[]): void {
  activityRail.dismissed = ids;
  saveIds(dismissedKey(activityRail.viewer), ids);
}

export function dismissRailItem(id: string): void {
  if (!activityRail.dismissed.includes(id)) setDismissed([...activityRail.dismissed, id]);
}

export function restoreRailItem(id: string): void {
  setDismissed(activityRail.dismissed.filter((d) => d !== id));
}

export function restoreAllRailItems(): void {
  setDismissed([]);
}

export function markRailItemSeen(id: string): void {
  if (activityRail.seen.includes(id)) return;
  activityRail.seen = [...activityRail.seen, id];
  saveIds(seenKey(activityRail.viewer), activityRail.seen);
}
