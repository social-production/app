// Who may ring this device is written on the person's own chain, once (`holo/signals.ts`). After a network
// reset the same person starts a new chain without it: the device must write it again, or it never
// rings (a real computer, 1 Jan 2027, with an account carried over the reset of 27 Dec).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fake } from './load.mjs';

const kept = new Map();
globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) };
const net = (globalThis.ringNet = { dna: 1, granted: [] });
fake('#lib/holo/incoming.ts', 'export const onDirectSignal = () => () => undefined;');
fake('#lib/holo/connection.ts', `
  import { CellType } from '@holochain/client';
  const net = globalThis.ringNet;
  const cell = () => [new Uint8Array(39).fill(net.dna), new Uint8Array(39).fill(9)];
  export const callZome = async () => undefined;
  export const connection = async () => ({ ws: {
    appInfo: async () => ({ cell_info: { conversation: [{ type: CellType.Provisioned, value: { cell_id: cell() } }] } }),
    grantDirectSignalCapability: async ({ cell_id }) => net.granted.push(cell_id[0][0]),
  } });`);
const { acceptSignals } = await import('#lib/holo/signals.ts');

test('once on each network, and again on the next one', async () => {
  await acceptSignals();
  await acceptSignals();
  assert.deepEqual(net.granted, [1]);
  net.dna = 2;
  await acceptSignals();
  await acceptSignals();
  assert.deepEqual(net.granted, [1, 2]);
});
