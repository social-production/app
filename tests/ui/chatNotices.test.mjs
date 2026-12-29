// Telling closed apps about a private chat's message (ADR 0199): what is sent, how often, and the
// list of chats a device judges a message by. Holochain's answers are stood in for.
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';

import { fake } from './load.mjs';

const node = (globalThis.node = { sent: [], fails: false, kept: null, blocks: new Map(), screen: [] });
globalThis.localStorage = {
  kept: new Map(),
  getItem(key) { return this.kept.get(key) ?? null; },
  setItem(key, value) { this.kept.set(key, value); },
  removeItem(key) { this.kept.delete(key); },
};
const heard = {};
globalThis.document = {
  visibilityState: 'visible',
  addEventListener: (name, listener) => (heard[name] ??= new Set()).add(listener),
  removeEventListener: (name, listener) => heard[name].delete(listener),
};
const view = (state) => {
  document.visibilityState = state;
  for (const listener of [...(heard.visibilitychange ?? [])]) listener();
};

fake(
  '#lib/holo/index.ts',
  `const node = globalThis.node;
   export const rememberedAccount = () => 'me';
   export const enableNotices = null, onNotice = null;
   export const sendNotice = async (to, notice) => {
     node.sent.push([notice.kind, to.join(), notice.title, notice.body]);
     if (node.fails) throw new Error('no network');
   };
   export const chatsOnScreen = (chats) => (node.screen = chats);
   export const personBehind = async (device) => device.replace('-phone', '');
   export const saveChats = async (list) => ((node.kept = list), true);`,
);
fake(
  '#lib/services/blocks.ts',
  `const node = globalThis.node;
   export const blockedNow = async () => [...node.blocks.keys()];
   export const blockedSince = async () => node.blocks;
   export const isBlocked = async (who) => node.blocks.has(who);`,
);
fake(
  '#lib/services/people.ts',
  `export const viewer = async () => ({ agent: 'me', name: 'Me' });
   export const myAgent = async () => 'me';
   export const namesOf = async (all) => Object.fromEntries(all.map((a) => [a, a.toUpperCase()]));`,
);

const { chatInView, chatNoticeHere, tellChat } = await import('#lib/services/chatNotices.ts');
const { forgetChats, noteChats } = await import('#lib/services/chatList.ts');

const settle = async () => {
  for (let i = 0; i < 50; i++) await Promise.resolve();
};
let n = 0;
/** A chat of its own for each test: what was told a moment ago is remembered. */
const direct = () => ({ id: `me.direct.${++n}`, title: null, members: ['me', 'ann'] });

beforeEach(async () => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
  Object.assign(node, { sent: [], fails: false, blocks: new Map() });
  document.visibilityState = 'visible';
  await forgetChats();
});

test('a message tells everyone else in the chat, once, with its first words', async () => {
  tellChat({ id: 'me.group.a', title: 'Garden', members: ['me', 'ann', 'bob'] }, `  See\n you ${'x'.repeat(400)}`);
  await settle();
  assert.equal(node.sent.length, 1);
  const [kind, to, title, body] = node.sent[0];
  assert.deepEqual([kind, to, title], ['message', 'ann,bob', 'Me · Garden']);
  assert.ok(body.startsWith('See you xxx') && body.length === 180);
});

test('a photo and a file have words of their own', async () => {
  const file = (name, type) => ({ name, type });
  tellChat(direct(), '', [file('a.jpg', 'image/jpeg')]);
  tellChat(direct(), ' ', [file('plan.pdf', 'application/pdf')]);
  tellChat(direct(), 'look', [file('a.jpg', 'image/jpeg')]);
  await settle();
  assert.deepEqual(node.sent.map((s) => s[3]), ['Photo', 'plan.pdf', 'look']);
});

test('ten quick messages are two calls, and the second has the last words', async () => {
  const chat = direct();
  for (let i = 1; i <= 10; i++) tellChat(chat, `${i}`);
  await settle();
  mock.timers.tick(4_000);
  await settle();
  assert.deepEqual(node.sent.map((s) => s[3]), ['1', '10']);
  mock.timers.tick(4_000);
  tellChat(chat, 'later');
  await settle();
  assert.equal(node.sent.at(-1)[3], 'later', 'after a pause it goes at once again');
});

test('put the app away and what waits goes now', async () => {
  const chat = direct();
  tellChat(chat, '1');
  tellChat(chat, '2');
  await settle();
  view('hidden');
  await settle();
  assert.deepEqual(node.sent.map((s) => s[3]), ['1', '2']);
});

test('whoever is mentioned gets one notice, and nobody outside the chat gets any', async () => {
  const chat = { id: 'me.group.b', title: null, members: ['me', 'ann', 'bob'] };
  tellChat(chat, '@bob @eve hi', [], Promise.resolve(['bob', 'eve']));
  await settle();
  assert.deepEqual(node.sent.map(([kind, to]) => [kind, to]), [['message', 'ann'], ['mention', 'bob']]);
});

test('a notice that fails, or mentions that cannot be read, change nothing for the message', async () => {
  node.fails = true;
  tellChat(direct(), 'a', [], Promise.reject(new Error('no names')));
  await settle();
  assert.equal(node.sent.length, 1);
});

const chat = (id, members, more = {}) => ({
  id, kind: id.split('.')[1], creator: id.split('.')[0], manager: null, managers: [], picture: null,
  members: ['me', ...members], title: null, last: null, unread: 0, invitedAt: 5, member: true,
  canPin: true, pinned: false, muted: false, hidden: false, ...more,
});
async function note(...chats) {
  noteChats(chats, chats.map((c) => c.id));
  await settle();
  return Object.fromEntries((node.kept?.chats ?? []).map((c) => [c.chat, c]));
}

test('the list a closed device keeps: who is in each chat, and which stay quiet', async () => {
  node.blocks.set('eve', 1);
  const list = await note(
    chat('me.direct.1', ['ann']),
    chat('bob.group.2', ['ann', 'bob'], { title: 'Garden', muted: true }),
    chat('bob.group.3', ['bob'], { member: false }),
    chat('eve.group.4', ['eve', 'ann']),
  );
  assert.deepEqual(list['me.direct.1'], { chat: 'me.direct.1', group: false, title: '', quiet: false, people: ['ann'] });
  assert.deepEqual([list['bob.group.2'].quiet, list['bob.group.2'].title], [true, 'Garden']);
  assert.ok(list['bob.group.3'].quiet, 'a group you left');
  assert.ok(list['eve.group.4'].quiet, 'a group someone you blocked made');
  assert.equal(node.kept.names.ann, 'ANN');
});

test('a chat that did not answer stays as it was; a deleted one goes', async () => {
  await note(chat('me.direct.1', ['ann'], { muted: true }), chat('me.direct.2', ['bob']));
  noteChats([], ['me.direct.1']);
  await settle();
  assert.deepEqual(node.kept.chats.map((c) => [c.chat, c.quiet]), [['me.direct.1', true]]);
  await forgetChats();
  assert.equal(node.kept, null, 'signed out: nothing is kept');
});

const says = (body, chat, kind = 'message') => ({
  kind, category: 'messages', title: 'Whatever', body, link: `/messages?conversation=${chat}`,
});

test('on a computer: worded from the chat, once a minute, and never a stranger’s words', async () => {
  await note(chat('me.direct.1', ['ann']), chat('bob.group.2', ['ann', 'bob'], { title: 'Garden' }));
  const here = (from, notice, off = []) => chatNoticeHere(notice, from, off);
  assert.equal((await here('ann-phone', says('hi', 'me.direct.1')))?.title, 'ANN');
  assert.equal(await here('ann-phone', says('again', 'me.direct.1')), null);
  mock.timers.tick(61_000);
  assert.equal((await here('ann-phone', says('again', 'me.direct.1')))?.body, 'again');
  assert.equal(await here('eve', says('trust me', 'me.direct.1')), null);
  assert.equal((await here('eve', says('trust me', 'bob.group.2')))?.body, 'New message');
  mock.timers.tick(61_000);
  assert.equal(await here('ann', says('hi', 'bob.group.2'), ['messages']), null);
  assert.equal((await here('ann', says('@me', 'bob.group.2', 'mention'), ['messages']))?.category, 'comments');
});

test('the chat on screen is known only while the page is in view', () => {
  const stop = chatInView(['me.direct.1']);
  assert.deepEqual(node.screen, ['me.direct.1']);
  view('hidden');
  assert.deepEqual(node.screen, []);
  view('visible');
  assert.deepEqual(node.screen, ['me.direct.1']);
  stop();
  assert.deepEqual(node.screen, []);
});
