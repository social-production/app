// The home feed outlives the page that made it (`feedKeep.svelte.ts`). Coming back from a card, Home,
// Global and Region stopped switching: what Svelte works out inside a page freezes when it goes
// (found on a real phone, 1 Jan 2027).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as $ from 'svelte/internal/client';

import { fake } from './load.mjs';

globalThis.liveState = true;
globalThis.localStorage ??= { getItem: () => null, setItem: () => undefined };
fake('#lib/features/projects/feed/homeFeedState.svelte.ts', `
  export class HomeFeedState {
    scope = $state('home');
    shownScope = $derived(this.scope);
  }`);
const { homeFeed } = await import('#lib/features/projects/feed/feedKeep.svelte.ts');

test('the feed still switches after the page that made it is left', () => {
  const leave = $.effect_root(() => assert.equal(homeFeed().feed.shownScope, 'home'));
  leave();
  const { feed } = homeFeed();
  feed.scope = 'global';
  assert.equal(feed.shownScope, 'global');
});
