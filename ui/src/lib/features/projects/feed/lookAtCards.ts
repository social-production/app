import type { ProjectCard } from '#lib/domain/projects.ts';

import { news, type Found } from './catchUp.svelte.ts';
import { FeedState } from './feedState.svelte.ts';

/** Cards on screen take their newer counts, in place; ones that are gone go when `whole` (all of
 * them were read). */
export function refreshed<T extends { id: string }>(shown: T[], now: T[], whole: boolean): T[] {
  const byId = new Map(now.map((item) => [item.id, item]));
  return shown
    .filter((item) => !whole || byId.has(item.id))
    .map((item) => byId.get(item.id) ?? item);
}

export function freshen(shown: FeedState, now: FeedState): void {
  shown.items = refreshed(shown.items, now.items, !now.hasMore);
}

/** Loads one list of cards again beside the one on screen (a profile's, a channel's) and says
 * what's new in it (ADR 0176). */
export async function lookAtCards(
  feed: FeedState,
  me: string,
  warm: (rows: unknown[]) => Promise<void>,
): Promise<Found | null> {
  const now = new FeedState(feed.search, feed.creator, feed.tag, feed.personal);
  now.sort = feed.sort;
  now.window = feed.window;
  await now.reload();
  if (now.error) return null;
  await warm(now.items);
  const row = (c: ProjectCard) => ({ key: c.id, madeAt: c.createdAt, by: c.creator });
  return {
    ...news(feed.items.map(row), now.items.map(row), feed.loadedAt, me),
    show: () => {
      feed.show(now.page());
      feed.loadedAt = now.loadedAt;
    },
    update: () => {
      freshen(feed, now);
      feed.loadedAt = now.loadedAt;
    },
  };
}
