// What a silent call leaves on this device: kinds and states, never an address (ADR 0200).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import './load.mjs';

const store = new Map();
globalThis.localStorage = { setItem: (k, v) => store.set(k, v) };
const { PATH_RECORD, PathRecorder } = await import('#lib/services/callPathRecord.ts');

const line = (ip, type, port = 5000) => ({
  candidate: `candidate:1 1 udp 1 ${ip} ${port} typ ${type} raddr 10.0.0.2 rport 5000 ufrag secret`,
});

test('kinds, pair states and counts of checks; no address, port or name', async () => {
  const pair = (state) => ({ type: 'candidate-pair', state, requestsSent: 40, responsesReceived: 0 });
  let stats = new Map([['1', pair('in-progress')], ['2', pair('in-progress')], ['3', { type: 'transport' }]]);
  const peer = {
    iceConnectionState: 'failed',
    connectionState: 'failed',
    getStats: async () => stats,
  };
  const recorder = new PathRecorder(peer);
  await recorder.look();
  stats = new Map(); // Chrome forgets the pairs once all have failed.
  await recorder.keep(
    [line('10.0.0.2', 'host'), line('203.0.113.7', 'srflx')],
    [line('2001:db8::1', 'host'), line('abc.local', 'host')],
  );
  const kept = store.get(PATH_RECORD);
  assert.deepEqual(JSON.parse(kept), {
    sent: { host: 1, srflx: 1 },
    received: { host6: 1, 'host-hidden': 1 },
    state: 'failed / failed',
    pairs: { 'in-progress': 2 },
    checks: { sent: 80, answered: 0, received: 0 },
  });
  assert.doesNotMatch(kept, /\d+\.\d+|:db8|local|secret|5000/);
});
