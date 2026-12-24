// Voice calls in a direct chat at phone width (ADR 0050, web's CallHost). Two new accounts:
// Ann messages Bob, then calls him from the chat header. Bob's screen rings wherever he is in
// the app; he declines the first call (Ann sees "Call declined"), accepts the second (both
// see the timer, audio from Chromium's fake microphone), and Ann ends it. Then ADR 0181: while
// Bob blocks Ann her call doesn't ring; with a phone that a push can wake, Ann keeps ringing past
// 15 s and Bob answers in the app he opens only then. With Bob's app closed and nothing to wake,
// Ann's next call says "Not available right now". Each call leaves web's line in the chat
// (ADR 0051): "Call declined", one "Voice call · 0:0X" on both phones, then "No answer".
//   node tests/e2e/calls.mjs http://localhost:4174 [screens dir]
// It signs up two test accounts, so it may run against the live test network too.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

import { BASE, browser, device, errors, log, messageFromProfile, signUp } from './lib.mjs';

const out = process.argv[3] ?? 'screens';
mkdirSync(out, { recursive: true });
const phone = { width: 390, height: 844 };
const stamp = Date.now().toString(36).slice(-5);
const [annName, bobName] = [`ann${stamp}`, `bob${stamp}`];
const hello = `Can I call you? ${stamp}`;

const screen = (page) => page.locator('.call-screen');
const status = (page) => page.locator('.call-screen .call-status');
const line = (page, text) => page.locator('.chat-panel .call-line', { hasText: text });
const row = (page, name) => page.locator('.conversation-row', { hasText: name }).first();

async function statusIs(page, pattern, timeout = 60_000) {
  await page.locator('.call-screen .call-status', { hasText: pattern }).waitFor({ timeout });
}

const ann = await device({ viewport: phone });
await signUp(ann, annName);
const bob = await device({ viewport: phone });
await signUp(bob, bobName);
await bob.goto(`${BASE}/settings`);
const key = bob.locator('#settings-account .key');
await key.waitFor({ timeout: 60_000 });
const bobKey = (await key.innerText()).trim();
log('two accounts signed up');

await ann.goto(`${BASE}/profile/${bobKey}`);
await messageFromProfile(ann, bobName, hello);
const chatUrl = ann.url();
log('ann messaged bob');

// Bob's node learns of the chat through his inbox; wait until his list shows it.
for (let i = 0; i < 20 && !(await row(bob, annName).count()); i++) {
  await bob.goto(`${BASE}/messages`);
  await bob.waitForTimeout(5000);
}
await row(bob, annName).waitFor({ timeout: 10_000 });
await bob.goto(`${BASE}/`);
log('bob has the chat');

const callButton = ann.getByRole('button', { name: `Call ${bobName}` });
await ann.screenshot({ path: `${out}/phone390-call-button.png` });
await callButton.click();
await statusIs(ann, 'Ringing…', 10_000);
await statusIs(bob, 'Incoming voice call');
assert.equal(await bob.locator('#call-title').innerText(), annName, 'the ring names Ann');
await bob.screenshot({ path: `${out}/phone390-call-ringing.png` });
await bob.getByRole('button', { name: 'Decline' }).click();
await statusIs(ann, 'Call declined');
log('bob declined the first call');

await screen(ann).waitFor({ state: 'detached', timeout: 15_000 });
await callButton.click();
await statusIs(bob, 'Incoming voice call');
await bob.getByRole('button', { name: 'Accept' }).click();
await statusIs(ann, /^\d\d:\d\d$/);
await statusIs(bob, /^\d\d:\d\d$/);
await ann.waitForTimeout(3000);
assert.match(await status(ann).innerText(), /^00:0[2-9]$/, 'the timer runs');
await ann.screenshot({ path: `${out}/phone390-call-active.png` });
await ann.getByRole('button', { name: 'Back to the app' }).click();
await ann.locator('.call-pill').waitFor();
await ann.screenshot({ path: `${out}/phone390-call-pill.png` });
await ann.locator('.call-pill').click();
await ann.getByRole('button', { name: 'End call' }).click();
await statusIs(bob, /^Call ended/);
log('bob accepted the second call; ann ended it');

await line(ann, 'Call declined').waitFor({ timeout: 60_000 });
await line(ann, /Voice call · 0:0\d/).waitFor({ timeout: 60_000 });
await ann.screenshot({ path: `${out}/phone390-call-lines.png` });
await bob.goto(chatUrl);
await line(bob, /Voice call · 0:0\d/).waitFor({ timeout: 120_000 });
await line(bob, 'Call declined').waitFor({ timeout: 60_000 });
await bob.waitForTimeout(6000);
assert.equal(await line(bob, 'Voice call').count(), 1, 'both phones logged it: one line');
assert.equal(await line(ann, 'Voice call').count(), 1, 'one line for Ann too');
await bob.goto(`${BASE}/`);
log('the declined and the finished call left their lines');

// Someone you blocked doesn't ring your app, and isn't told why.
await ann.goto(`${BASE}/settings`);
const annKey = (await ann.locator('#settings-account .key').innerText({ timeout: 60_000 })).trim();
await ann.goto(chatUrl);
await bob.goto(`${BASE}/profile/${annKey}`);
await bob.getByRole('button', { name: `More for ${annName}` }).click();
await bob.getByRole('menuitem', { name: `Block ${annName}` }).click();
await bob.getByRole('button', { name: 'Block', exact: true }).click();
await bob.waitForTimeout(3000);
await callButton.click();
await statusIs(ann, 'Not available right now', 40_000);
assert.equal(await screen(bob).count(), 0, 'nothing rings for someone you blocked');
await screen(ann).waitFor({ state: 'detached', timeout: 15_000 });
await bob.getByRole('button', { name: `More for ${annName}` }).click();
await bob.getByRole('menuitem', { name: `Unblock ${annName}` }).click();
await bob.waitForTimeout(3000);
log('a blocked caller does not ring');

// Bob's app is closed, on a phone that a push can wake: what the Android app adds to the page.
// The push itself needs Google; here he "opens the app" by hand, 20 seconds into the ring.
await bob.context().addInitScript(() => {
  const key = btoa(String.fromCharCode(...new Uint8Array(32).fill(9)));
  window.SpPush = {
    state: () => JSON.stringify({
      device: 'and-e2e', publicKey: key, mode: 'fcm', platform: 'android', token: 'e2e',
      google: true, unifiedPush: false, allowed: true, fullScreen: true,
    }),
    use() {}, ask() {}, takeLink: () => null, call: () => null, ringOver() {}, callGone() {},
    setCallers: (list) => localStorage.setItem('e2e-callers', list),
  };
});
await bob.goto(`${BASE}/`);
await bob.waitForFunction(() => localStorage.getItem('sp_relays_joined.2'), null, { timeout: 120_000 });
await bob.waitForFunction((name) => localStorage.getItem('e2e-callers')?.includes(name), annName, {
  timeout: 120_000,
});
log('the phone is registered with the relay and knows who may call it');
const phoneContext = bob.context();
await bob.close();
await callButton.click();
await ann.waitForTimeout(20_000);
await statusIs(ann, 'Ringing…', 1_000);
const woken = await phoneContext.newPage();
await woken.goto(`${BASE}/`);
await statusIs(woken, 'Incoming voice call');
await woken.getByRole('button', { name: 'Accept' }).click();
await statusIs(ann, /^\d\d:\d\d$/);
await statusIs(woken, /^\d\d:\d\d$/);
await ann.getByRole('button', { name: 'End call' }).click();
await statusIs(woken, /^Call ended/);
log('a closed app is rung for longer than 15 seconds, and answers');

// A new account for the last call: nothing of theirs can be woken.
const cat = await device({ viewport: phone });
const catName = `cat${stamp}`;
await signUp(cat, catName);
await cat.goto(`${BASE}/settings`);
const catKey = (await cat.locator('#settings-account .key').innerText({ timeout: 60_000 })).trim();
await screen(ann).waitFor({ state: 'detached', timeout: 15_000 });
await ann.goto(`${BASE}/profile/${catKey}`);
await messageFromProfile(ann, catName, hello);
await phoneContext.close();
await cat.context().close();
await ann.getByRole('button', { name: `Call ${catName}` }).click();
await statusIs(ann, 'Not available right now', 40_000);
log('a call to a closed app that nothing can wake is not available');
await line(ann, 'No answer').waitFor({ timeout: 60_000 });
log('it left "No answer"');

assert.deepEqual(errors, [], 'no page errors');
log('calls ok');
await browser.close();
