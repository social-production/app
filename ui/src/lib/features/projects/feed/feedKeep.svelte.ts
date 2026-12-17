/**
 * The home feed outlives its page (owner, 2026-12-09: "back should take you to where you were
 * in the feed, not refresh it"). Opening a card and coming back, with the dock's back button
 * or the phone's, finds the same cards at the same place; after a few minutes it reloads.
 */
import { HomeFeedState } from './homeFeedState.svelte.ts';

/** How long kept cards are shown again without reloading. */
const FRESH_MS = 5 * 60 * 1000;

const box = $state({ search: '' });
let feed: HomeFeedState | null = null;
let left: { key: string; y: number; card: string | null; offset: number; at: number } | null = null;

/** The one home feed, searching for whatever the page last set. */
export function homeFeed(): { feed: HomeFeedState; box: { search: string } } {
  feed ??= new HomeFeedState(() => box.search);
  return { feed, box };
}

/** Leaving the feed: remember what it showed, how far down you were, the card you opened and
 * how far from the top of the screen it was. */
export function leaveFeed(key: string, y: number, card: string | null = null, offset = 0): void {
  left = { key, y, card, offset, at: Date.now() };
}

/** Coming back to the same feed soon after: where to scroll to, else null (reload it). */
export function resumeFeed(key: string): { y: number; card: string | null; offset: number } | null {
  const was = left;
  left = null;
  if (!was || was.key !== key || Date.now() - was.at > FRESH_MS) return null;
  return { y: was.y, card: was.card, offset: was.offset };
}
