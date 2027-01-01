// The sheet that explains the microphone shows before the first call, not before every one: inside
// the Android app and in Safari the page is always told "prompt", also long after it was allowed.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import './load.mjs';

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, v),
  removeItem: (k) => store.delete(k),
};
let state;
Object.defineProperty(globalThis, 'navigator', {
  value: { permissions: { query: async () => ({ state }) } },
});
const { micAnswer, micAsk, micReady, micWorked, whyNot } = await import('#lib/features/calls/micPrimer.svelte.ts');

beforeEach(() => {
  store.clear();
  state = 'prompt';
  micAsk.open = false;
});

test('before the first call it explains; once the microphone worked it no longer does', async () => {
  const first = micReady();
  await new Promise(setImmediate);
  assert.equal(micAsk.open, true);
  micAnswer(true);
  assert.equal(await first, true);
  micWorked(true);
  assert.equal(await micReady(), true);
  assert.equal(micAsk.open, false);
});

test('refused since then: it explains again, and says so when it is blocked', async () => {
  micWorked(true);
  micWorked(false);
  void micReady();
  await new Promise(setImmediate);
  assert.equal(micAsk.open, true);
  micAnswer(false);
  micWorked(true);
  state = 'denied';
  void micReady();
  await new Promise(setImmediate);
  assert.deepEqual([micAsk.open, micAsk.blocked], [true, true]);
});

test('an app whose web view has no calls says so, and not that the microphone is missing', async () => {
  const { RTCPeerConnection } = globalThis;
  assert.match(whyNot(), /Microphone/);
  delete globalThis.RTCPeerConnection;
  assert.match(whyNot(), /in your browser/);
  globalThis.RTCPeerConnection = RTCPeerConnection;
});
