// The notifications page opens on the list this device showed last (owner, 29 Dec 2026: slow), and
// nothing out of a private chat or space is written down for that.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fake } from './load.mjs';

const kept = new Map();
globalThis.localStorage = {
  get length() { return kept.size; },
  key: (i) => [...kept.keys()][i] ?? null,
  getItem: (key) => kept.get(key) ?? null,
  setItem: (key, value) => void kept.set(key, value),
  removeItem: (key) => void kept.delete(key),
};
fake('#lib/holo/index.ts', `export const rememberedAccount = () => 'me';`);

const item = (id, target) => ({
  id, kind: 'mention', subject: 'project', seed: 's', actor: 'ann', title: 'Garden', body: id, lead: null,
  projectMode: 'productive', target, createdAt: 1, isUnread: true,
});

test('the last list is kept, without private ones, and goes on sign-out', async () => {
  const first = await import('#lib/stores/notifications.svelte.ts');
  first.showNotifications([
    item('vote', { open: 'vote', voteTarget: 'x' }),
    item('secret chat', { conversation: 'c' }),
    item('shared with me', { space: 'p' }),
    { ...item('secret meeting', { tab: 'chat', comment: 'x' }), seed: 'abc.private.xyz' },
    { ...item('secret meetup', null), seed: 'abc.organized.xyz' },
  ]);
  assert.equal(first.notifications.items.length, 5);
  const { readNotificationCopy, forgetNotificationCopies } = await import('#lib/stores/notificationCopies.ts');
  assert.deepEqual(readNotificationCopy('me').map((n) => n.id), ['vote']);
  assert.doesNotMatch([...kept.values()].join(), /secret|shared/);

  // The app starts again: nothing in memory.
  const again = await import('#lib/stores/notifications.svelte.ts?again');
  assert.equal(again.hasKeptNotifications(), true);
  again.showKeptNotifications();
  assert.deepEqual(again.notifications.items.map((n) => n.id), ['vote']);
  assert.equal(again.notifications.unread, 1);

  forgetNotificationCopies();
  assert.equal(again.hasKeptNotifications(), false);
});
