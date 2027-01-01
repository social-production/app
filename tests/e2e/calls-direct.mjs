// "Only call directly" (Settings, Privacy; ADR 0201) at phone width. Two new accounts whose networks
// never meet (each page drops what it hears of the other's addresses). Without the switch both
// phones ask for a relay. With it on Ann's phone neither does, whoever calls; both screens say that one of
// them has it on, not who. The switch survives a reload.
//   node tests/e2e/calls-direct.mjs http://localhost:4174 [screens dir]
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

import { newPerson, phone, screen, screenGone, startChat, statusIs } from './callLib.mjs';
import { BASE, browser, device, errors, log } from './lib.mjs';

const out = process.argv[3] ?? 'screens';
mkdirSync(out, { recursive: true });
const stamp = Date.now().toString(36).slice(-5);
const [annName, bobName] = [`ann${stamp}`, `bob${stamp}`];

let asked = [];
async function person(name) {
  const page = await device({ viewport: phone });
  await page.addInitScript(() => {
    RTCPeerConnection.prototype.addIceCandidate = async () => undefined;
  });
  page.on('request', (r) => r.url().endsWith('/call/relay') && r.method() === 'POST' && asked.push(name));
  const { key } = await newPerson(page, name);
  return { page, key };
}
const { page: ann } = await person(annName);
const { page: bob, key: bobKey } = await person(bobName);
const chat = await startChat(ann, annName, bob, bobName, bobKey, `Hello ${stamp}`);
await bob.goto(chat);
log('two accounts with a chat');

const reason = (page) => screen(page).getByText('one of you has “Only call directly” on');
const noAudio = /^Couldn't connect/;

/** `from` calls `to`, who accepts; both wait until they are told that there is no sound. */
async function silentCall(from, to, toName) {
  asked = [];
  await from.getByRole('button', { name: `Call ${toName}` }).click();
  await statusIs(to, 'Incoming voice call');
  await to.getByRole('button', { name: 'Accept' }).click();
  await Promise.all([statusIs(from, noAudio, 60_000), statusIs(to, noAudio, 60_000)]);
}
async function hangUp(page, other) {
  await page.getByRole('button', { name: 'End call' }).click();
  await Promise.all([screenGone(page), screenGone(other)]);
}

await silentCall(ann, bob, bobName);
assert.deepEqual([...new Set(asked)].sort(), [annName, bobName].sort(), 'both ask for a relay');
assert.equal(await reason(ann).count(), 0);
await screen(ann).getByText('Try again in a moment.').waitFor();
await ann.screenshot({ path: `${out}/phone390-no-way-call.png` });
await hangUp(ann, bob);
log('switch off: both phones ask for a relay');

await ann.goto(`${BASE}/settings`);
const toggle = ann.getByRole('switch', { name: 'Only call directly' });
await toggle.click();
await ann.reload();
await toggle.waitFor();
assert.equal(await toggle.getAttribute('aria-checked'), 'true', 'kept on this device');
await toggle.scrollIntoViewIfNeeded();
await ann.screenshot({ path: `${out}/phone390-only-direct.png` });

await ann.goto(chat);
await silentCall(ann, bob, bobName);
assert.deepEqual(asked, [], 'neither asks for a relay');
await reason(ann).waitFor();
await reason(bob).waitFor();
await ann.screenshot({ path: `${out}/phone390-only-direct-call.png` });
await hangUp(ann, bob);
log('switch on, she calls: no relay on either side, and both screens say why');

await silentCall(bob, ann, annName);
assert.deepEqual(asked, [], 'neither asks for a relay');
await reason(ann).waitFor();
await reason(bob).waitFor();
log('switch on, she is called: the same');

assert.deepEqual(errors, [], 'no page errors');
log('calls-direct ok');
await browser.close();
