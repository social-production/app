/**
 * The home feed outlives its page (owner, 2026-12-09: "back should take you to where you were
 * in the feed, not refresh it"). Opening a card and coming back, with the dock's back button
 * or the phone's, finds the same cards at the same place; after a few minutes it reloads.
 */
import { HomeFeedState } from './homeFeedState.svelte.ts';

const box = $state({ search: '' });
let feed: HomeFeedState | undefined;

/** Made outside the page that asks first: what is worked out from its state ($derived) would stop
 * changing for good once that page is left, and Home, Global and Region no longer switched. */
function made(): HomeFeedState {
  let one: HomeFeedState | undefined;
  $effect.root(() => void (one = new HomeFeedState(() => box.search)));
  return one as unknown as HomeFeedState;
}

/** The one home feed, searching for whatever the page last set. */
export function homeFeed(): { feed: HomeFeedState; box: { search: string } } {
  feed ??= made();
  return { feed, box };
}
