// A call's burst of signals asks once who the other person's devices are (ADR 0200).
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';

import { fake } from './load.mjs';

const it = (globalThis.it = { asked: 0, sent: [], fail: false });
fake(
  '#lib/holo/connection.ts',
  `export const connection = async () => ({ ws: {
     appInfo: async () => ({ cell_info: { conversation: [{ type: 'provisioned', value: { cell_id: [new Uint8Array([1]), new Uint8Array([2])] } }] } }),
     sendDirectSignal: async (s) => void globalThis.it.sent.push(s.signal),
   } });
   export const callZome = async () => { globalThis.it.asked++; if (globalThis.it.fail) throw new Error('timeout'); return ['device']; };`,
);
fake('#lib/holo/incoming.ts', `export const onDirectSignal = () => () => {};`);

const { sendSignal } = await import('#lib/holo/signals.ts');
const KEY = 'u' + Buffer.alloc(39, 7).toString('base64url');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['Date'], now: 1e12 });
  Object.assign(it, { asked: 0, sent: [], fail: false });
});

test('twenty signals at once: one question, sent in order; later it asks again', async () => {
  await Promise.all(Array.from({ length: 20 }, (_, i) => sendSignal(KEY, i)));
  assert.equal(it.asked, 1);
  assert.deepEqual(it.sent, Array.from({ length: 20 }, (_, i) => i));
  mock.timers.tick(5_001);
  await sendSignal(KEY, 20);
  assert.equal(it.asked, 2, 'a device that has just joined is found');
});

test('a question that failed is asked again at once', async () => {
  mock.timers.tick(60_000);
  it.fail = true;
  await assert.rejects(sendSignal(KEY, 1));
  it.fail = false;
  await sendSignal(KEY, 2);
  assert.deepEqual(it.sent, [2]);
});
