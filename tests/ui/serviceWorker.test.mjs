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
let kept;
const listeners = {};

const self = {
  sodium,
  navigator: { language: 'en' },
  location: { origin: 'https://example.org' },
  addEventListener: (name, listener) => (listeners[name] = listener),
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
  importScripts: () => vm.runInContext(file('sw-calls.js'), context),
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
