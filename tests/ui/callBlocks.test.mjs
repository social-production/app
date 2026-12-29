// Who may ring you (ADR 0181): the check on arriving call signals, and the list a closed device
// judges pushes by. The app's own services, with Holochain's answers stood in for.
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';

import { fake } from './load.mjs';

const node = (globalThis.node = { chats: [], blocks: [], fails: false, sent: [], phone: null, signal: null });
globalThis.localStorage = {
  kept: new Map(),
  getItem(key) { return this.kept.get(key) ?? null; },
  setItem(key, value) { this.kept.set(key, value); },
  removeItem(key) { this.kept.delete(key); },
};

fake(
  '#lib/holo/index.ts',
  `const node = globalThis.node;
   export const keptApart = (what, one, ask) => ask();
   export const hashToString = (x) => x;
   export const stringToHash = (x) => x;
   export async function callZome(role, zome, fn, payload) {
     if (node.fails) throw new Error('busy');
     if (fn === 'my_blocks') return node.blocks.map((agent) => ({ agent, at: 1000 }));
     if (fn === 'block') return void node.blocks.push(payload);
     if (fn === 'unblock') return void (node.blocks = node.blocks.filter((b) => b !== payload));
     throw new Error('not expected: ' + fn);
   }
   export const acceptSignals = async () => {};
   export const onSignal = (listener) => { node.signal = listener; return () => {}; };
   export const sendSignal = async (to, data) => { node.sent.push([to, JSON.parse(new TextDecoder().decode(data)).type]); };
   export const devicesOf = async (person) => [person + '-phone', person + '-desk'];
   export const pushIsOn = async () => false;
   export const saveCallers = async () => {};
   export const setPhoneCallers = (list) => { node.phone = JSON.parse(list); return true; };
   export const phonePush = () => ({ device: 'and-1' });
   export const askPhoneNotifications = null, onPhoneCall = null, onPhoneLink = null, phoneCall = null,
     phoneCallGone = null, phoneRingOver = null, registerPhone = null, rejoinRelays = null,
     takePhoneLink = null, usePhonePush = null;`,
);
fake(
  '#lib/services/messages.ts',
  `export const myChats = async () => globalThis.node.chats.map((seed) => ({ seed, at: 0 }));
   export const chatSummary = async (seed) => ({ kind: 'direct', member: true, members: ['me', seed.split('.')[2]] });`,
);
fake(
  '#lib/services/people.ts',
  `export const myAgent = async () => 'me';
   export const cachedPerson = async () => ({ profile: null });
   export const namesOf = async (all) => Object.fromEntries(all.map((a) => [a, a.toUpperCase()]));`,
);

const { openCallChannel } = await import('../../ui/src/lib/services/calls.ts');
const { blockPerson, unblockPerson } = await import('../../ui/src/lib/services/blocks.ts');
const { syncCallers, forgetCallers } = await import('../../ui/src/lib/services/callers.ts');

const heard = [];
openCallChannel((envelope) => heard.push([envelope.type, envelope.fromUserId, envelope.fromUsername]));

async function rings(from, chat) {
  heard.length = 0;
  const invite = { callId: 'c1', conversationId: chat, type: 'invite', payload: {} };
  node.signal(from, new TextEncoder().encode(JSON.stringify(invite)));
  for (let i = 0; i < 50; i++) await Promise.resolve();
  return heard.length > 0;
}

beforeEach(async () => {
  mock.timers.reset();
  Object.assign(node, { fails: false, chats: ['ann.direct.x', 'me.direct.cat', 'eve.group.y'] });
  for (const who of [...node.blocks]) await unblockPerson(who);
});

test('the other person of a direct chat rings, under the name you know them by', async () => {
  assert.ok(await rings('ann', 'ann.direct.x'));
  assert.deepEqual(heard, [['invite', 'ann', 'ANN']]);
  assert.ok(await rings('cat', 'me.direct.cat'), 'in a chat you started too');
});

test('nobody else does: a stranger, someone in a group, or a chat that is not yours', async () => {
  assert.equal(await rings('eve', 'ann.direct.x'), false);
  assert.equal(await rings('eve', 'eve.group.y'), false);
  assert.equal(await rings('eve', 'eve.direct.z'), false);
});

test('someone you blocked does not ring, and does again once unblocked', async () => {
  await blockPerson('ann');
  assert.equal(await rings('ann', 'ann.direct.x'), false);
  assert.ok(await rings('cat', 'me.direct.cat'));
  await unblockPerson('ann');
  assert.ok(await rings('ann', 'ann.direct.x'));
});

test('while the block list cannot be read nobody rings, and that is not remembered', async () => {
  await blockPerson('ann'); // forgets the list read before
  node.fails = true;
  assert.equal(await rings('ann', 'ann.direct.x'), false);
  assert.equal(await rings('cat', 'me.direct.cat'), false);
  node.fails = false;
  assert.ok(await rings('cat', 'me.direct.cat'), 'the next invite is judged properly');
  assert.equal(await rings('ann', 'ann.direct.x'), false);
});

test('a block made on another device counts here within minutes', async () => {
  mock.timers.enable({ apis: ['Date'], now: Date.now() });
  assert.ok(await rings('ann', 'ann.direct.x'));
  node.blocks = ['ann'];
  mock.timers.tick(6 * 60_000);
  assert.equal(await rings('ann', 'ann.direct.x'), false);
});

test('the list for a closed phone: direct chats only, without the blocked, whose devices it names', async () => {
  assert.equal(await syncCallers(), 2);
  assert.deepEqual(node.phone, {
    callers: [
      { chat: 'ann.direct.x', person: 'ann', name: 'ANN' },
      { chat: 'me.direct.cat', person: 'cat', name: 'CAT' },
    ],
    blocked: [],
  });
  await blockPerson('ann');
  assert.equal(await syncCallers(), 1);
  assert.deepEqual(node.phone.callers.map((c) => c.person), ['cat']);
  assert.deepEqual(node.phone.blocked, ['ann', 'ann-phone', 'ann-desk']);
});

test('signed out, nobody is on the list', async () => {
  await syncCallers();
  await forgetCallers();
  assert.deepEqual(node.phone, { callers: [], blocked: [] });
});
