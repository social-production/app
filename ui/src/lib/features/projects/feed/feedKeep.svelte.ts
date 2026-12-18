/**
 * The home feed outlives its page (owner, 2026-12-09: "back should take you to where you were
 * in the feed, not refresh it"). Opening a card and coming back, with the dock's back button
 * or the phone's, finds the same cards at the same place; after a few minutes it reloads.
 */
import { HomeFeedState } from './homeFeedState.svelte.ts';

const box = $state({ search: '' });
let feed: HomeFeedState | null = null;

/** The one home feed, searching for whatever the page last set. */
export function homeFeed(): { feed: HomeFeedState; box: { search: string } } {
  feed ??= new HomeFeedState(() => box.search);
  return { feed, box };
}
