// The copies of Home this device opens on: one for each tab, an empty one too (ADR 0176).
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { fake } from './load.mjs';

fake('#lib/services/awake.ts', 'export const wakeAccount = async () => {};');

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => void store.set(k, v),
  removeItem: (k) => void store.delete(k),
  key: (i) => [...store.keys()][i] ?? null,
  get length() {
    return store.size;
  },
};
const { forgetFeedCopies, readFeedCopy, saveFeedCopy } = await import('#lib/stores/feedCopies.ts');
const { news } = await import('#lib/features/projects/feed/catchUp.svelte.ts');

beforeEach(() => store.clear());

test('each tab opens on its own feed, whichever was seen last', () => {
  saveFeedCopy('ann', 'region:popular', { rows: [] });
  saveFeedCopy('ann', 'global:popular', { rows: ['a post'] });
  assert.deepEqual(readFeedCopy('ann', 'region:popular'), { rows: [] });
  assert.deepEqual(readFeedCopy('ann', 'global:popular'), { rows: ['a post'] });
  assert.equal(readFeedCopy('ann', 'home:following'), null);
  assert.equal(readFeedCopy('bob', 'global:popular'), null);
});

test('the copy of an older app is used once more, and all go on sign-out', () => {
  store.set('feed-copy:ann', JSON.stringify({ at: Date.now(), feed: { rows: ['old'] } }));
  assert.deepEqual(readFeedCopy('ann', 'global:popular'), { rows: ['old'] });
  saveFeedCopy('ann', 'global:popular', { rows: ['new'] });
  assert.equal(readFeedCopy('ann', 'region:popular'), null);
  forgetFeedCopies();
  assert.equal(store.size, 0);
});

test('for an empty feed everything that is there now is new', () => {
  const lastYear = { key: 'p1', madeAt: 1, by: 'bob' };
  assert.equal(news([], [lastYear], Date.now(), 'ann').added, true);
  assert.equal(news([], [], Date.now(), 'ann').added, false);
  assert.equal(news([{ key: 'p2' }], [lastYear], Date.now(), 'ann').added, false);
});
