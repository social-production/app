// A private message tells a closed app (ADR 0199). Ann writes to Bob, whose browser has push on: his
// app is closed, so what shows comes from the push alone, sealed by Ann's app, passed on by the
// relay and judged by his real service worker (pushLib.mjs). Direct chat, many quick messages, a
// chat open on screen, a photo, a group with a mention, a muted chat, the Settings switch, and a
// person he blocked.
//   node tests/e2e/message-notices.mjs http://localhost:4174 [screens dir]
// It signs up two accounts and the dev founders vote, so it runs only against a local seed node.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

import { approveRelay, newPerson, phone, row, startChat } from './callLib.mjs';
import { BASE, browser, device, errors, log, messageFromProfile, startGroup } from './lib.mjs';
import { pushable } from './pushLib.mjs';

const out = process.argv[3] ?? 'screens';
mkdirSync(out, { recursive: true });
const stamp = Date.now().toString(36).slice(-5);
const [annName, bobName, catName] = ['ann', 'bob', 'cat'].map((n) => n + stamp);
const group = `Garden ${stamp}`;

const [ann, bob, cat] = await Promise.all([1, 2, 3].map(() => device({ viewport: phone })));
await approveRelay();
const { key: annKey } = await newPerson(ann, annName);
const { key: bobKey } = await newPerson(bob, bobName);
await newPerson(cat, catName);
log('three accounts signed up; the relay is approved');
const chat = new URL(await startChat(ann, annName, bob, bobName, bobKey, 'hello')).searchParams.get('conversation');
const phoneOfBob = await pushable(bob);
const knows = (what) =>
  phoneOfBob.outside.waitForFunction((text) => localStorage.getItem('sp_chat_list')?.includes(text), what, { timeout: 120_000 });
await knows(chat);
log('bob has push on, and his device knows the chat');

const write = async (page, body) => {
  await page.getByRole('textbox', { name: 'Write a message...' }).fill(body);
  await page.getByRole('button', { name: 'Send', exact: true }).click();
};
/** Nothing new shows, though a push came: long enough for one to arrive and be judged. */
const stays = async (what, pushes) => {
  await ann.waitForTimeout(12_000);
  const now = await phoneOfBob.shown();
  assert.equal(now.length, 0, `${what}: ${JSON.stringify(now)}`);
  assert.ok(phoneOfBob.pushes >= pushes, `${what}: the push did come (${phoneOfBob.pushes})`);
};
const openBob = async (path = '/') => {
  const page = await bob.context().newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${BASE}${path}`);
  return page;
};

// Closed.
await bob.close();
let from = Date.now();
await write(ann, 'See you at 6');
let [n] = await phoneOfBob.until('a message', (all) => all.length === 1);
log(`a message shows ${((Date.now() - from) / 1000).toFixed(1)} s after Send`);
assert.deepEqual([n.title, n.body], [annName, 'See you at 6']);
assert.equal(n.link, `/messages?conversation=${encodeURIComponent(chat)}`);

// Ten quick ones: the same notification, with the last words, and few pushes.
const before = phoneOfBob.pushes;
const { heard } = n;
for (let i = 1; i <= 10; i++) await write(ann, `quick ${i}`);
const all = await phoneOfBob.until('ten messages', ([one]) => one?.body === 'quick 10');
assert.equal(all.length, 1, 'one notification for the chat');
assert.equal(all[0].heard, heard, 'and no second sound within the minute');
assert.ok(phoneOfBob.pushes - before <= 6, `ten messages made ${phoneOfBob.pushes - before} pushes`);
log(`ten quick messages: one notification, one sound, ${phoneOfBob.pushes - before} pushes`);

// Bob opens the chat: the notification goes, and none comes while he reads.
let open = await openBob(`/messages?conversation=${encodeURIComponent(chat)}`);
await open.locator('.chat-log').getByText('quick 10').waitFor({ timeout: 120_000 });
await phoneOfBob.until('reading clears it', (now) => now.length === 0);
let had = phoneOfBob.pushes;
await write(ann, 'you are reading this');
await open.locator('.chat-log').getByText('you are reading this').waitFor({ timeout: 60_000 });
await stays('nothing while the chat is open', had + 1);
log('reading the chat clears it, and nothing shows while it is open');

// Elsewhere in the app it shows again.
await open.goto(`${BASE}/settings`);
await ann.locator('input[type="file"]').first().setInputFiles({
  name: 'bed.png', mimeType: 'image/png',
  buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'),
});
await ann.getByRole('button', { name: 'Send', exact: true }).click();
[n] = await phoneOfBob.until('a photo', (now) => now.length === 1);
assert.deepEqual([n.title, n.body], [annName, 'Photo']);
log('a photo says so');

// Settings: Messages off, and on again.
await open.locator('#settings-notifications').scrollIntoViewIfNeeded();
await open.screenshot({ path: `${out}/phone390-settings-messages.png` });
const toggle = open.locator('#settings-notifications').getByRole('switch', { name: /^Messages/ });
await toggle.click();
await phoneOfBob.clear();
had = phoneOfBob.pushes;
await write(ann, 'switched off');
await stays('Messages off in Settings', had + 1);
await toggle.click();
log('Messages can be switched off in Settings');

// A group, and a mention in it: one notification, naming both.
await ann.goto(`${BASE}/messages`);
await startGroup(ann, group, [bobName, catName], 'who has a ladder?');
await open.goto(`${BASE}/messages`);
await row(open, group).waitFor({ timeout: 120_000 });
const seedOfGroup = new URL(ann.url()).searchParams.get('conversation');
await knows(seedOfGroup);
await phoneOfBob.clear();
await open.close();
await write(ann, `@${bobName} have you?`);
await phoneOfBob.until('a mention', (now) => now.length === 1);
await write(ann, 'or anyone');
[n] = await phoneOfBob.until('after the mention', ([one]) => one?.body === 'or anyone');
assert.equal(n.title, `${annName} · ${group}`);
assert.equal((await phoneOfBob.shown()).length, 1, 'the mention and the message are one');
log('a group names the sender and the group; a mention is no second notification');

// Muted.
open = await openBob('/messages');
await row(open, group).click({ button: 'right' });
await open.getByRole('menuitem', { name: 'Mute' }).click();
await open.waitForFunction((id) => JSON.parse(localStorage.getItem('sp_chat_list')).chats.find((c) => c.chat === id)?.quiet, seedOfGroup, { timeout: 60_000 });
await open.waitForTimeout(1000);
await open.close();
await phoneOfBob.clear();
had = phoneOfBob.pushes;
await write(ann, `@${bobName} are you there?`);
await stays('a muted group', had + 1);
log('a muted chat stays quiet, mentions too');

// Someone new writes while the app is closed: that there is a message, not what a stranger says.
await cat.goto(`${BASE}/profile/${bobKey}`);
await messageFromProfile(cat, bobName, 'you do not know me yet');
[n] = await phoneOfBob.until('a chat the device does not know', (now) => now.length === 1);
assert.deepEqual([n.title, n.body], ['Social Production', 'New message']);
log('a new chat says there is a message, without its words');
open = await openBob(n.link);
await open.locator('.chat-log').getByText('you do not know me yet').waitFor({ timeout: 120_000 });
await phoneOfBob.until('reading a new chat clears it', (now) => now.length === 0);
await open.close();
log('its link opens the chat, and that clears it');

// Blocked.
open = await openBob(`/profile/${annKey}`);
await open.getByRole('button', { name: `More for ${annName}` }).click();
await open.getByRole('menuitem', { name: `Block ${annName}` }).click();
await open.getByRole('button', { name: 'Block', exact: true }).click();
const callers = () =>
  open.evaluate(
    () =>
      new Promise((resolve) => {
        const db = indexedDB.open('sp-relay', 1);
        db.onsuccess = () => {
          const get = db.result.transaction('device').objectStore('device').get('callers');
          get.onsuccess = () => resolve(get.result?.blocked ?? []);
        };
      }),
  );
from = Date.now();
while (!(await callers()).includes(annKey)) {
  assert.ok(Date.now() - from < 60_000, 'his device writes down whom he blocked');
  await open.waitForTimeout(250);
}
log(`his device knows ${((Date.now() - from) / 1000).toFixed(1)} s after he blocks her`);
await open.close();
await phoneOfBob.clear();
await ann.goto(`${BASE}/messages?conversation=${encodeURIComponent(chat)}`);
had = phoneOfBob.pushes;
await write(ann, 'can you hear me?');
await stays('someone he blocked', had + 1);
log('nothing from someone he blocked');

assert.deepEqual(errors, [], 'no page errors');
log('message notices ok');
await browser.close();
