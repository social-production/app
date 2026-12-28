// Android 17 blocks a call's sound on the hotspot until it is asked for (ADR 0200).
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import './load.mjs';

let asked;
let doors;
beforeEach(() => {
  asked = 0;
  doors = ['192.168.43.1:7000'];
  globalThis.window = {
    __TAURI_INTERNALS__: { invoke: async () => doors },
    SpNearby: { state: () => 'refused', ask: () => asked++ },
  };
  Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'Android' }, configurable: true });
});
const { nearbyAllowed, openCallDoors } = await import('#lib/holo/callDoors.ts');

test('a call with a door asks Android; one without a hotspot asks nothing', async () => {
  assert.deepEqual(await openCallDoors('10.0.0.2:5000'), doors);
  assert.equal(asked, 1);
  doors = [];
  await openCallDoors('10.0.0.2:5000');
  assert.equal(asked, 1);
});

test('an app from before this, and a browser, still work', async () => {
  delete window.SpNearby;
  assert.deepEqual(await openCallDoors('10.0.0.2:5000'), doors);
  assert.equal(nearbyAllowed(), '');
  delete window.__TAURI_INTERNALS__;
  assert.deepEqual(await openCallDoors('10.0.0.2:5000'), []);
});
