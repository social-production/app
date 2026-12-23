import type { FeedWindow, ProjectCard } from '#lib/domain/projects.ts';

/** Where this device keeps the feed's scope and audience (web keeps them in its settings). */
export const KEYS = { scope: 'sp_feed_scope', audience: 'sp_home_audience' };

export function readChoice<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return allowed.includes(value as T) ? (value as T) : fallback;
  } catch {
    return fallback;
  }
}

export function keepChoice(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private windows may refuse storage; the choice then lasts for this page only.
  }
}

const DAY_MICROS = 86_400_000_000;

/** The oldest comment a feed window shows, in microseconds. */
export function windowStart(window: FeedWindow): number {
  const days = { today: 1, week: 7, month: 31 }[window as string] ?? 0;
  return days ? Date.now() * 1000 - days * DAY_MICROS : 0;
}

/** Your private communities' events matching the search (the index never sees them). */
export function matching(cards: ProjectCard[], q: string): ProjectCard[] {
  const needle = q.trim().toLowerCase();
  if (!needle) return cards;
  return cards.filter((c) => `${c.title} ${c.summary}`.toLowerCase().includes(needle));
}
