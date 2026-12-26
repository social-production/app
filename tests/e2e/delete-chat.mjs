// Deleting a private chat for yourself (ADR 0197), at phone width. Maria and Jordan talk; Maria
// deletes the chat and it is gone from her list, also after a reload, and can't be opened by its
// address. Jordan keeps every message, with a line saying what happened, and writes again: Maria
// gets a new chat with only that. Then a group is left with its messages deleted.
//   node tests/e2e/delete-chat.mjs http://localhost:4174 [screens dir]
// It signs up two test accounts, so it may run against the live test network too.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

import { BASE, browser, device, errors, log, messageFromProfile, signUp, startGroup } from './lib.mjs';

const out = process.argv[3] ?? 'screens';
mkdirSync(out, { recursive: true });
const phone = { viewport: { width: 390, height: 844 } };
const slow = { timeout: 60_000 };
const stamp = Date.now().toString(36).slice(-5);
const [mariaName, jordanName] = [`maria${stamp}`, `jordan${stamp}`];

const bubble = (page, text) => page.locator('.chat-log').getByText(text).first();
const row = (page, name) => page.locator('.conversation-row', { hasText: name }).first();
async function rowShows(page, name) {
  await page.goto(`${BASE}/messages`);
  await row(page, name).waitFor({ timeout: 120_000 });
  return row(page, name);
}
async function send(page, text) {
  await page.getByRole('textbox', { name: 'Write a message...' }).fill(text);
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await bubble(page, text).waitFor(slow);
}
async function fromMenu(page, item) {
  await page.getByRole('button', { name: 'Chat menu' }).click();
  await page.getByRole('menuitem', { name: item }).click();
  return page.getByRole('alertdialog');
}
/** The list has loaded, and `name` isn't in it. */
async function listWithout(page, name) {
  await page.locator('.conversation-row, .empty-block').first().waitFor(slow);
  assert.equal(await row(page, name).count(), 0, `${name} isn't in the list`);
}

const maria = await device(phone);
await signUp(maria, mariaName);
const jordan = await device(phone);
await signUp(jordan, jordanName);
await jordan.goto(`${BASE}/settings`);
const key = jordan.locator('#settings-account .key');
await key.waitFor(slow);
await maria.goto(`${BASE}/profile/${(await key.innerText()).trim()}`);
await messageFromProfile(maria, jordanName, 'Can you bring the big pot?');
await (await rowShows(jordan, mariaName)).click();
await bubble(jordan, 'Can you bring the big pot?').waitFor(slow);
await send(jordan, 'Yes, and two boxes of tomatoes.');
await bubble(maria, 'Yes, and two boxes of tomatoes.').waitFor(slow);
const old = maria.url();
log('maria and jordan talk');

const ask = await fromMenu(maria, 'Delete chat');
await ask.getByText(`${jordanName} keeps their copy.`).waitFor();
// Both accounts are on this server, so everything has arrived: no warning.
await ask.getByRole('button', { name: 'Delete', exact: true }).click(slow);
await maria.waitForURL(/\/messages$/, slow);
await maria.getByText('Chat deleted').waitFor(slow);
await maria.screenshot({ path: `${out}/phone390-chat-gone.png` });
await maria.waitForTimeout(9000);
await listWithout(maria, jordanName);
await maria.reload();
await listWithout(maria, jordanName);
await maria.goto(old);
await maria.waitForTimeout(6000);
assert.equal(await maria.getByText('tomatoes').count(), 0, 'its address opens nothing');
log('the chat is gone from her list, also after a reload');

// Jordan keeps it all, and knows.
await bubble(jordan, `${mariaName} deleted the messages above. You still have them.`).waitFor({ timeout: 120_000 });
await bubble(jordan, 'Can you bring the big pot?').waitFor();
await bubble(jordan, 'Can you bring the big pot?').click();
assert.deepEqual(
  (await jordan.getByRole('menuitem').allInnerTexts()).map((t) => t.trim()),
  ['Copy', 'View profile'],
  'the deleted ones can’t be answered',
);
await jordan.keyboard.press('Escape');
await send(jordan, 'Did you find the lid as well?');
await jordan.screenshot({ path: `${out}/phone390-chat-kept.png` });
await jordan.goto(`${BASE}/messages`);
await row(jordan, mariaName).waitFor(slow);
assert.equal(await jordan.locator('.conversation-row').count(), 1, 'one conversation in his list');
log('jordan keeps every message and writes again');

await (await rowShows(maria, jordanName)).click();
await bubble(maria, 'Did you find the lid as well?').waitFor(slow);
await bubble(maria, `You deleted the earlier messages. ${jordanName} still has them.`).waitFor();
assert.equal(await maria.locator('.chat-log').getByText('tomatoes').count(), 0, 'the old ones stay away');
await maria.screenshot({ path: `${out}/phone390-chat-new.png` });
await send(maria, 'It was in the shed.');
await (await rowShows(jordan, mariaName)).click();
await bubble(jordan, 'It was in the shed.').waitFor(slow);
await bubble(jordan, 'Yes, and two boxes of tomatoes.').waitFor();
log('maria gets a new chat with only the new message, and answers in it');

// Maria deletes it again while Jordan's app isn't looking. What he writes before it knows would be
// lost in the old chat, so it moves to the new one.
const looking = (page, on) =>
  page.evaluate((state) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
    document.dispatchEvent(new Event('visibilitychange'));
  }, on ? 'visible' : 'hidden');
await looking(jordan, false);
await (await fromMenu(maria, 'Delete chat')).getByRole('button', { name: 'Delete', exact: true }).click(slow);
await maria.waitForURL(/\/messages$/, slow);
await maria.waitForTimeout(9000);
await listWithout(maria, jordanName);
await jordan.getByRole('textbox', { name: 'Write a message...' }).fill('Which shed?');
await jordan.getByRole('button', { name: 'Send', exact: true }).click();
await looking(jordan, true);
await (await rowShows(maria, jordanName)).click();
await bubble(maria, 'Which shed?').waitFor(slow);
assert.equal(await maria.locator('.chat-log').getByText('in the shed').count(), 0);
await jordan.reload();
const last = jordan.locator('.chat-log .chat-message').last();
await last.getByText('Which shed?').waitFor(slow);
assert.equal(await jordan.locator('.chat-log').getByText('Which shed?').count(), 1, 'moved, not copied');
log('a message written before his app knew still arrives');

// Jordan deletes too: his list is empty, and Maria's says so.
await (await fromMenu(jordan, 'Delete chat')).getByRole('button', { name: 'Delete', exact: true }).click(slow);
await jordan.waitForURL(/\/messages$/, slow);
await jordan.waitForTimeout(9000);
await listWithout(jordan, mariaName);
await bubble(maria, `${jordanName} deleted the messages above. You still have them.`).waitFor({ timeout: 120_000 });
log('both can delete');

// A group, left with its messages.
await maria.goto(`${BASE}/messages`);
await startGroup(maria, `Pot crew ${stamp}`, [jordanName], 'Welcome');
const leave = await fromMenu(maria, 'Leave group');
await leave.getByRole('checkbox', { name: /Also delete its messages/ }).check();
await leave.getByRole('button', { name: 'Leave', exact: true }).click();
await maria.waitForURL(/\/messages$/, slow);
await maria.waitForTimeout(9000);
await listWithout(maria, `Pot crew ${stamp}`);
await (await rowShows(jordan, `Pot crew ${stamp}`)).click();
await bubble(jordan, `${mariaName} left the group.`).waitFor({ timeout: 120_000 });
await bubble(jordan, 'Welcome').waitFor();
log('she left the group and deleted its messages; jordan keeps his');

assert.deepEqual(errors, [], 'no page errors');
log('delete-chat: ok');
await browser.close();
