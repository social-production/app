// ADR 0186: a phone's push address reaches the relays only while notifications are allowed, and is
// taken back when they are turned off, on signing out, and when a relay didn't answer the first time.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { fake } from './load.mjs';

const calls = [];
let route = null;
let answers = true;
const relay = new Uint8Array(39).fill(7);
globalThis.zome = async (_role, _zome, fn, payload) => {
  calls.push([fn, payload]);
  if (fn === 'list_relays') return [{ agent: relay, standing: 'approved', founding: true }];
  if (fn === 'my_agent') return new Uint8Array(39).fill(1);
  if (fn === 'route_of') return route;
  if (fn === 'set_route') route = payload;
  if (fn === 'unregister_with' && !answers) throw new Error('offline');
  return null;
};
fake(
  '#lib/holo/connection.ts',
  `export const callZome = (...a) => globalThis.zome(...a);
   export const connection = async () => ({ ws: { myPubKey: new Uint8Array(39).fill(1) } });`,
);
fake(
  '#lib/holo/push.ts',
  `export const fromBase64Url = () => new Uint8Array(32).fill(3);`,
);

const kept = new Map();
globalThis.localStorage = {
  getItem: (k) => kept.get(k) ?? null,
  setItem: (k, v) => void kept.set(k, v),
  removeItem: (k) => void kept.delete(k),
};
const phone = { allowed: false, token: null, forgets: 0 };
globalThis.window = {
  SpPush: {
    state: () =>
      JSON.stringify({
        device: 'phone-1',
        publicKey: 'x',
        platform: phone.token && 'android',
        token: phone.token,
        allowed: phone.allowed,
      }),
    forget: () => {
      phone.forgets++;
      phone.token = null;
    },
  },
};

const { leavePhonePush, registerPhone, resumePhonePush } = await import(
  '../../ui/src/lib/holo/phonePush.ts'
);
const said = (fn) => calls.filter(([name]) => name === fn).length;

beforeEach(() => {
  resumePhonePush();
  calls.length = 0;
  kept.clear();
  route = null;
  answers = true;
  Object.assign(phone, { allowed: true, token: 'token-1', forgets: 0 });
});

test('nothing is sent before notifications are allowed', async () => {
  phone.allowed = false;
  assert.equal(await registerPhone(), false);
  assert.deepEqual(calls, []);
});

test('allowed: registered once, and listed in the route', async () => {
  assert.equal(await registerPhone(), true);
  assert.equal(await registerPhone(), true);
  assert.equal(said('register_with'), 1);
  assert.deepEqual(route.devices.map((d) => d.id), ['phone-1']);
});

test('turned off: the relays forget it, once', async () => {
  await registerPhone();
  route.devices.unshift({ id: 'web-1', key: relay });
  Object.assign(phone, { allowed: false, token: null });
  await registerPhone();
  await registerPhone();
  assert.equal(said('unregister_with'), 1);
  assert.deepEqual(route.devices.map((d) => d.id), ['web-1'], "the person's browser stays");
});

test('a relay that is offline is asked again', async () => {
  await registerPhone();
  phone.allowed = false;
  answers = false;
  await registerPhone();
  answers = true;
  await registerPhone();
  await registerPhone();
  assert.equal(said('unregister_with'), 2);
});

test('signing out gives the address back, and nothing registers it meanwhile', async () => {
  await registerPhone();
  await leavePhonePush();
  assert.equal(said('unregister_with'), 1);
  assert.equal(phone.forgets, 1);
  phone.token = 'token-2';
  assert.equal(await registerPhone(), false);
  resumePhonePush(); // They stay after all.
  assert.equal(await registerPhone(), true);
  assert.equal(said('register_with'), 2);
});
