// Calls that don't simply connect (ADR 0050, 0181), at phone width. Ann calls Bob, who has two
// browsers open: she hangs up first, he answers on one (the other says so), he declines on one
// (both stop), and nobody picks up. Then his app is closed. Every call she gave up on leaves
// "Missed call" for him. Last, Cat, who has no chat with Bob, sends his app invites a changed app
// could send, one naming Ann's chat: nothing rings and she hears nothing back.
//   node tests/e2e/calls-missed.mjs http://localhost:4174 [screens dir]
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

import { evenChatIds, line, newPerson, phone, press, row, screen, screenGone, startChat, statusIs } from './callLib.mjs';
import { BASE, browser, device, errors, log, phraseSignIn } from './lib.mjs';

const out = process.argv[3] ?? 'screens';
mkdirSync(out, { recursive: true });
const stamp = Date.now().toString(36).slice(-5);
const [annName, bobName, catName] = ['ann', 'bob', 'cat'].map((n) => n + stamp);
const timer = /^\d\d:\d\d$/;

const ann = await device({ viewport: phone });
await ann.addInitScript(evenChatIds);
const { key: annKey } = await newPerson(ann, annName);
const bob = await device({ viewport: phone });
const { key: bobKey, words } = await newPerson(bob, bobName);
const chatUrl = await startChat(ann, annName, bob, bobName, bobKey, `Hello ${stamp}`);
const bob2 = await device({ viewport: phone });
await phraseSignIn(bob2, words);
const both = [bob, bob2];
const ring = async () => {
  await ann.getByRole('button', { name: `Call ${bobName}` }).click();
  await Promise.all(both.map((page) => statusIs(page, 'Incoming voice call')));
};
const allGone = () => Promise.all([ann, ...both].map(screenGone));
log('bob is signed in on two devices');

await ring();
await Promise.all([...both.map((page) => statusIs(page, 'Call ended', 15_000)), press(ann, 'End call')]);
await allGone();
log('ann hung up first: both devices stop ringing');

await ring();
await press(bob2, 'Accept');
await statusIs(bob, 'Answered on another device', 15_000);
await Promise.all([statusIs(ann, timer), statusIs(bob2, timer)]);
await bob.screenshot({ path: `${out}/phone390-call-elsewhere.png` });
await screenGone(bob);
await ann.waitForTimeout(2000);
await statusIs(ann, timer, 1_000);
await statusIs(bob2, timer, 1_000);
await press(bob2, 'End call');
await statusIs(ann, /^Call ended/);
await allGone();
log('one device answered, the other stopped, and the call went on');

await ring();
// A finished call leaves the screen after 2.5 s, so look at both at once.
await Promise.all([
  statusIs(ann, 'Call declined', 15_000),
  statusIs(bob2, 'Call ended', 15_000),
  press(bob, 'Decline'),
]);
await allGone();
log('declined on one device: the other stops too');

const began = Date.now();
await ring();
await Promise.all([
  statusIs(ann, 'No answer', 70_000),
  ...both.map((page) => statusIs(page, 'Call ended', 75_000)),
]);
const waited = (Date.now() - began) / 1000;
assert.ok(waited > 40, `an open app rings for 45 seconds, not ${waited}`);
await allGone();
log(`nobody answered: ann gave up after ${Math.round(waited)} s`);

await bob2.context().close();
const bobContext = bob.context();
await bob.close();
await ann.getByRole('button', { name: `Call ${bobName}` }).click();
await statusIs(ann, 'Not available right now', 40_000);
await line(ann, 'No answer').nth(2).waitFor({ timeout: 60_000 });
assert.equal(await line(ann, 'No answer').count(), 3, 'three calls nobody took');

const later = await bobContext.newPage();
later.on('pageerror', (e) => errors.push(String(e)));
await later.addInitScript(countInvites);
await later.goto(`${BASE}/messages`);
await row(later, annName).locator('.unread-pill').waitFor({ timeout: 120_000 });
await later.screenshot({ path: `${out}/phone390-call-missed-row.png` });
await later.goto(chatUrl);
await line(later, 'Missed call').nth(2).waitFor({ timeout: 120_000 });
assert.equal(await line(later, 'Missed call').count(), 3, 'one line for each missed call');
assert.equal(await line(later, /Voice call · 0:\d\d/).count(), 1);
assert.equal(await line(later, 'Call declined').count(), 1);
await later.screenshot({ path: `${out}/phone390-call-missed.png` });
assert.equal(await screen(later).count(), 0, 'a call that is over does not ring');
log('bob finds three missed calls, also the one while his app was closed');

/** In the page: count the call invites that reach this browser, whatever the app does with them. */
function countInvites() {
  window.invites = 0;
  const Real = window.WebSocket;
  window.WebSocket = class extends Real {
    constructor(...args) {
      super(...args);
      this.addEventListener('message', async ({ data }) => {
        const bytes = data instanceof Blob ? await data.arrayBuffer() : data;
        if (new TextDecoder().decode(bytes).includes('"type":"invite"')) window.invites += 1;
      });
    }
  };
}

/** In the page: send each invite to someone else, as a changed app could. `swaps` are pairs of
 * equally long byte strings. */
function redirectInvites(swaps) {
  const send = WebSocket.prototype.send;
  WebSocket.prototype.send = function (data) {
    if (typeof data === 'string' || data instanceof Blob) return send.call(this, data);
    const bytes = new Uint8Array(data.buffer ?? data, data.byteOffset ?? 0, data.byteLength).slice();
    if (new TextDecoder().decode(bytes).includes('"type":"invite"')) {
      for (const [from, to] of swaps)
        for (let i = 0; i + from.length <= bytes.length; i++)
          if (from.every((b, j) => bytes[i + j] === b)) bytes.set(to, i);
    }
    return send.call(this, bytes);
  };
}

const raw = (key) => [...Buffer.from(key.slice(1), 'base64url')];
const text = (value) => [...Buffer.from(value)];
const seedOf = (url) => new URL(url).searchParams.get('conversation');
const cat = await device({ viewport: phone });
await cat.addInitScript(evenChatIds);
await newPerson(cat, catName);
const catChat = await startChat(cat, catName, ann, annName, annKey, `Hi ${stamp}`);
const toBob = [raw(annKey), raw(bobKey)];
const asAnnsChat = [text(seedOf(catChat)), text(seedOf(chatUrl))];
assert.equal(asAnnsChat[0].length, asAnnsChat[1].length, 'chat ids are equally long');

for (const [what, swaps] of [
  ['a chat that is not his', [toBob]],
  ['his chat with Ann', [toBob, asAnnsChat]],
]) {
  await cat.goto(catChat);
  await cat.evaluate(redirectInvites, swaps);
  const before = await later.evaluate(() => window.invites);
  await cat.getByRole('button', { name: `Call ${annName}` }).click();
  await later.waitForFunction((n) => window.invites >= n + 3, before, { timeout: 60_000 });
  assert.equal(await screen(later).count(), 0, `a stranger naming ${what} does not ring`);
  await statusIs(cat, 'Not available right now', 40_000);
  assert.equal(await screen(later).count(), 0, `a stranger naming ${what} does not ring`);
  await screenGone(cat);
  log(`a stranger's invites reached bob's app, naming ${what}: nothing rang`);
}

assert.deepEqual(errors, [], 'no page errors');
log('missed calls ok');
await browser.close();
