// The service worker on a call's push (ADR 0181): real keys, passes and sealing, a pretend browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import vm from 'node:vm';

import sodium from 'libsodium-wrappers';

await sodium.ready;
const file = (name) => readFileSync(new URL(`../../ui/static/${name}`, import.meta.url), 'utf8');

/** An ed25519 key as Holochain writes it: a prefix, the 32 bytes, and 4 of location. */
function person() {
  const pair = sodium.crypto_sign_keypair();
  const raw = Uint8Array.from([132, 32, 36, ...pair.publicKey, 1, 2, 3, 4]);
  return { raw, secret: pair.privateKey, public: pair.publicKey };
}
const b64 = (bytes) => sodium.to_base64(bytes, sodium.base64_variants.URLSAFE_NO_PADDING);
const agent = (p) => `u${b64(p.raw)}`;

function step(signer, who, device) {
  const message = Uint8Array.from([...new TextEncoder().encode('sp-pass/1'), ...who.raw, ...device.raw]);
  const signature = sodium.crypto_sign_detached(message, signer.secret);
  return { device: sodium.to_hex(device.raw), signature: sodium.to_hex(signature) };
}
const pass = (who, ...steps) => ({ person: sodium.to_hex(who.raw), steps });

const [ann, annPhone, annDesk, eve, evePhone, browser] = Array.from({ length: 6 }, person);
const CHAT = 'ann.direct.1';
let shown;
let windows = [];
let kept;
const listeners = {};

const self = {
  sodium,
  navigator: { language: 'en' },
  location: { origin: 'https://example.org' },
  addEventListener: (name, listener) => (listeners[name] = listener),
  clients: { matchAll: async () => windows },
  registration: {
    getNotifications: async ({ tag }) => shown.filter((n) => n.tag === tag),
    showNotification: async (title, options) => {
      const n = { title, ...options, close: () => (shown = shown.filter((o) => o !== n)) };
      shown = [...shown.filter((o) => o.tag !== options.tag), n];
    },
  },
};
/** Just enough of IndexedDB to read what the page kept. */
const indexedDB = {
  open() {
    const request = {};
    const get = (name) => {
      const found = { result: kept[name] };
      queueMicrotask(() => found.onsuccess());
      return found;
    };
    request.result = { transaction: () => ({ objectStore: () => ({ get }) }) };
    queueMicrotask(() => request.onsuccess());
    return request;
  },
};
const context = vm.createContext({
  self, indexedDB, atob, URL, URLSearchParams, TextEncoder, TextDecoder, Uint8Array, queueMicrotask,
  MessageChannel, setTimeout, clearTimeout,
  importScripts: () => {
    for (const name of ['sw-calls.js', 'sw-chats.js']) vm.runInContext(file(name), context);
  },
});
vm.runInContext(file('sw.js'), context);

/** Push `notice` from `device`, with the pass it shows. */
async function push(device, shownPass, notice, call = notice.kind === 'call') {
  const nonce = sodium.randombytes_buf(24);
  const plain = JSON.stringify({ id: 'n', notice, ...(shownPass ? { pass: shownPass } : {}) });
  const data = sodium.crypto_box_easy(
    plain,
    nonce,
    sodium.crypto_sign_ed25519_pk_to_curve25519(browser.public),
    sodium.crypto_sign_ed25519_sk_to_curve25519(device.secret),
  );
  const relay = { from: b64(device.raw), id: 'n', call, nonce: b64(nonce), data: b64(data) };
  let done;
  listeners.push({ data: { json: () => ({ relay }) }, waitUntil: (p) => (done = p) });
  await done;
  return shown;
}
const notice = (kind, chat = CHAT, id = 'c1') => ({
  kind, category: 'calls', title: 'Whatever they say', body: '',
  link: `/messages?conversation=${chat}&call=${id}`,
});
const fromPhone = () => pass(ann, step(ann, ann, annPhone));

beforeEach(() => {
  shown = [];
  windows = [];
  kept = {
    me: { secret: browser.secret },
    callers: {
      callers: [{ chat: CHAT, person: agent(ann), name: 'Ann' }],
      blocked: [],
      words: { call: 'Incoming voice call', missed: 'Missed call' },
    },
  };
});

test('someone in your chats rings, under the name you know them by', async () => {
  const [n] = await push(annPhone, fromPhone(), notice('call'));
  assert.deepEqual([n.title, n.body, n.requireInteraction], ['Ann', 'Incoming voice call', true]);
});

test('a device added by another device rings too', async () => {
  const chain = pass(ann, step(ann, ann, annPhone), step(annPhone, ann, annDesk));
  assert.equal((await push(annDesk, chain, notice('call'))).length, 1);
});

test('a stranger does not ring, nor with a pass they made up, copied or left out', async () => {
  assert.equal((await push(evePhone, pass(eve, step(eve, eve, evePhone)), notice('call'))).length, 0);
  assert.equal((await push(evePhone, pass(ann, step(eve, ann, evePhone)), notice('call'))).length, 0);
  assert.equal((await push(evePhone, fromPhone(), notice('call'))).length, 0);
  assert.equal((await push(evePhone, null, notice('call'))).length, 0);
});

test('someone from your chats cannot ring as another chat', async () => {
  assert.equal((await push(annPhone, fromPhone(), notice('call', 'bob.direct.2'))).length, 0);
});

test('someone you blocked neither rings nor notifies', async () => {
  kept.callers = { callers: [], blocked: [agent(ann), agent(annDesk)], words: {} };
  assert.equal((await push(annPhone, fromPhone(), notice('call'))).length, 0);
  assert.equal((await push(annPhone, fromPhone(), notice('missed-call'))).length, 0);
  const reply = { kind: 'reply', category: 'comments', title: 'Ann replied', body: '', link: '/' };
  assert.equal((await push(annPhone, fromPhone(), reply)).length, 0);
  assert.equal((await push(annDesk, null, reply)).length, 0, 'nor by hiding whose device it is');
});

test('a call that cannot be opened does not ring; another notice still says something is new', async () => {
  kept.me = { secret: eve.secret };
  assert.equal((await push(annPhone, fromPhone(), notice('call'))).length, 0);
  const reply = { kind: 'reply', category: 'comments', title: 'Ann replied', body: '', link: '/' };
  assert.equal((await push(annPhone, fromPhone(), reply)).length, 1);
});

test('she gives up: the missed call takes the ring’s place', async () => {
  await push(annPhone, fromPhone(), notice('call'));
  const all = await push(annPhone, fromPhone(), notice('missed-call'));
  assert.equal(all.length, 1);
  assert.deepEqual([all[0].body, all[0].requireInteraction], ['Missed call', false]);
  assert.equal(all[0].data.link, `/messages?conversation=${CHAT}`);
});

test('the end arrives before the call: it does not ring', async () => {
  await push(annPhone, fromPhone(), notice('missed-call'));
  const all = await push(annPhone, fromPhone(), notice('call'));
  assert.deepEqual(all.map((n) => n.body), ['Missed call']);
});

test('answered on another device: the ring goes and nothing is left', async () => {
  await push(annPhone, fromPhone(), notice('call'));
  assert.equal((await push(annPhone, fromPhone(), notice('call-over'))).length, 0);
});

test('other notices show as before', async () => {
  const reply = { kind: 'reply', category: 'comments', title: 'Eve replied', body: 'Hi', link: '/x' };
  const [n] = await push(evePhone, pass(eve, step(eve, eve, evePhone)), reply);
  assert.deepEqual([n.title, n.body], ['Eve replied', 'Hi']);
});

// Private chats (ADR 0199).
const GROUP = 'bob.group.7';
const message = (body, chat = CHAT, kind = 'message') => ({
  kind, category: 'messages', title: 'Whatever they say', body, link: `/messages?conversation=${chat}`,
});
const annSays = (...args) => push(annPhone, fromPhone(), message(...args));
const eveSays = (...args) => push(evePhone, pass(eve, step(eve, eve, evePhone)), message(...args));
/** What the page wrote down: a chat with Ann and a group with her and the browser's owner. */
function knows({ quiet = false } = {}) {
  kept.chats = {
    chats: [
      { chat: CHAT, group: false, title: '', quiet, people: [agent(ann)] },
      { chat: GROUP, group: true, title: 'Garden', quiet: false, people: [agent(ann)] },
    ],
    names: { [agent(ann)]: 'Ann' },
    words: { message: 'New message', photo: 'Фото', hidden: 'Hidden' },
  };
}
const texts = () => shown.map((n) => [n.title, n.body]);

test('a message shows its sender as you know them, and in a group which one', async () => {
  knows();
  await annSays('See you at 6');
  await annSays('Photo', GROUP);
  assert.deepEqual(texts(), [['Ann', 'See you at 6'], ['Ann · Garden', 'Фото']]);
  assert.equal(shown[0].data.link, `/messages?conversation=${CHAT}`);
});

test('ten quick messages: one notification with the last words, one sound', async () => {
  knows();
  const loud = [];
  for (let i = 1; i <= 10; i++) loud.push((await annSays(`${i}`)).at(-1).renotify);
  assert.deepEqual(texts(), [['Ann', '10']]);
  assert.deepEqual(loud, [true, ...Array(9).fill(false)]);
  assert.equal(shown[0].silent, true);
  shown[0].data.heard -= 61_000;
  assert.equal((await annSays('a minute later')).at(-1).renotify, true);
});

test('a mention in a chat is the same one notification', async () => {
  knows();
  await annSays('hello');
  await annSays('@me look', CHAT, 'mention');
  assert.deepEqual(texts(), [['Ann', '@me look']]);
});

test('a muted chat stays quiet, mentions included', async () => {
  knows({ quiet: true });
  await annSays('hello');
  await annSays('@me', CHAT, 'mention');
  assert.deepEqual(shown, []);
});

test('the words of someone who is not in the chat are never shown', async () => {
  knows();
  await eveSays('trust me');
  assert.deepEqual(shown, [], 'a direct chat has two people');
  await eveSays('trust me', GROUP);
  await eveSays('trust me', 'eve.direct.9');
  await eveSays('trust me', 'eve.direct.10');
  assert.deepEqual(texts(), [['Garden', 'New message'], ['Social Production', 'New message']]);
});

test('a blocked person, and a copy that does not say who sent it, show nothing', async () => {
  knows();
  kept.callers.blocked = [agent(ann)];
  await annSays('hello');
  assert.deepEqual(shown, []);
  let done;
  listeners.push({ data: { json: () => message('unsealed') }, waitUntil: (p) => (done = p) });
  await done;
  assert.deepEqual(shown, []);
});

test('nothing while the chat is on screen here; another page in view changes nothing', async () => {
  knows();
  const page = (chats, visibilityState = 'visible') => ({
    visibilityState,
    postMessage: (_ask, [port]) => { port.postMessage(chats); port.close(); },
  });
  windows = [page([]), page([CHAT])];
  await annSays('you are reading this');
  assert.deepEqual(shown, []);
  windows = [page([CHAT], 'hidden'), page([GROUP])];
  await annSays('and not this');
  assert.deepEqual(texts(), [['Ann', 'and not this']]);
});

test('Settings on this device: categories, and showing what it is about', async () => {
  knows();
  kept.choices = { off: ['messages'], details: true };
  await annSays('hello');
  assert.deepEqual(shown, []);
  await annSays('@me', CHAT, 'mention');
  assert.equal(shown.length, 1, 'mentions are Comments too');
  kept.choices = { off: ['messages', 'comments'], details: true };
  shown = [];
  await annSays('@me', CHAT, 'mention');
  const reply = { kind: 'reply', category: 'comments', title: 'Ann replied', body: 'x', link: '/x' };
  await push(annPhone, fromPhone(), reply);
  assert.deepEqual(shown, []);
  kept.choices = { off: [], details: false };
  await annSays('a secret');
  await push(annPhone, fromPhone(), reply);
  assert.deepEqual(texts(), [
    ['Social Production', 'Hidden'],
    ['Something new on Social Production', ''],
  ]);
});
