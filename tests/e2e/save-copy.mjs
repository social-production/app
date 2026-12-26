// "Save a copy" at phone width (ADR 0169). Two new accounts: Ann sends Bob a message with HTML
// in it, then a photo and a file; she saves the chat plain and behind a password, and all her
// chats from Settings. Each file is opened from disk, offline, with no app: the words, photo and
// file are in it, what Ann typed stays text, and only the right password opens the locked one.
//   node tests/e2e/save-copy.mjs http://localhost:4174 [screens dir]
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { BASE, browser, device, errors, log, messageFromProfile, signUp } from './lib.mjs';

const out = process.argv[3] ?? 'screens';
mkdirSync(out, { recursive: true });
const phone = { width: 390, height: 844 };
const stamp = Date.now().toString(36).slice(-5);
const [annName, bobName] = [`ann${stamp}`, `bob${stamp}`];
const hello = `<b>Pier</b> at 5 & bring <script>window.bad=1</script> ${stamp}`;
const notes = `tide times ${stamp}\n`.repeat(200);

const [ann, bob] = await Promise.all([device({ viewport: phone }), device({ viewport: phone })]);
await signUp(ann, annName);
await signUp(bob, bobName);
await bob.goto(`${BASE}/settings`);
const key = bob.locator('#settings-account .key');
await key.waitFor({ timeout: 60_000 });
await ann.goto(`${BASE}/profile/${(await key.innerText()).trim()}`);
await messageFromProfile(ann, bobName, hello);
await ann.locator('.chat-message').first().waitFor({ timeout: 60_000 });
await ann.locator('input.attach-input[accept]').setInputFiles({
  name: 'dawn.png', mimeType: 'image/png', buffer: readFileSync('ui/static/favicon.png'),
});
await ann.locator('.attach-preview img').waitFor();
await ann.locator('input.attach-input:not([accept])').setInputFiles({
  name: 'tides.txt', mimeType: 'text/plain', buffer: Buffer.from(notes),
});
await ann.locator('.attach-preview', { hasText: 'tides.txt' }).waitFor();
await ann.getByRole('button', { name: 'Send', exact: true }).click();
await ann.locator('.chat-message .message-photo').waitFor({ timeout: 60_000 });
await ann.waitForTimeout(3000);
log('a chat with words, a photo and a file');

const sheet = ann.locator('.save-copy');
async function openSheet() {
  await ann.getByRole('button', { name: 'Chat menu' }).click();
  await ann.getByRole('menuitem', { name: 'Save a copy' }).click();
  await sheet.getByText('1 photo, 1 file').waitFor({ timeout: 60_000 });
}
async function save(name) {
  const [download] = await Promise.all([
    ann.waitForEvent('download', { timeout: 90_000 }),
    sheet.getByRole('button', { name: 'Save copy' }).click(),
  ]);
  const path = resolve(out, name);
  await download.saveAs(path);
  await sheet.getByText('Your copy is ready').waitFor();
  assert.match(download.suggestedFilename(), /\d{4}-\d\d-\d\d\.html$/);
  return path;
}
/** The file by itself: from disk, no network, no app. */
async function openFile(path) {
  const context = await browser.newContext({ viewport: phone, offline: true });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(pathToFileURL(path).href);
  return page;
}
async function complete(page) {
  await page.getByText(hello).waitFor({ timeout: 30_000 });
  assert.equal(await page.evaluate(() => window.bad), undefined, 'what Ann typed never runs');
  const width = await page.locator('img').evaluate((img) => img.decode().then(() => img.naturalWidth));
  assert.ok(width > 0, 'the photo is in the file');
  const href = await page.locator('a.file').getAttribute('href');
  assert.equal(Buffer.from(href.split(',')[1], 'base64').toString(), notes, 'the file is whole');
}

await openSheet();
await ann.screenshot({ path: `${out}/phone390-copy-sheet.png` });
const plain = await openFile(await save('copy-plain.html'));
await complete(plain);
await plain.getByRole('heading', { name: `Your chat with ${bobName}` }).waitFor();
await plain.screenshot({ path: `${out}/phone390-copy-file.png` });
await ann.screenshot({ path: `${out}/phone390-copy-done.png` });
await sheet.locator('.sheet-corner').click();
log('the plain copy opens by itself');

await openSheet();
await sheet.getByRole('switch', { name: 'Add a password' }).click();
assert.ok(await sheet.getByRole('button', { name: 'Save copy' }).isDisabled(), 'needs a password');
await sheet.getByLabel('What should the password be?').fill('café pier 5');
await ann.screenshot({ path: `${out}/phone390-copy-password.png` });
const path = await save('copy-locked.html');
assert.ok(!readFileSync(path, 'utf8').includes(stamp), 'nothing readable in the locked file');
const locked = await openFile(path);
await locked.getByLabel('What is the password?').fill('wrong');
await locked.getByRole('button', { name: 'Open' }).click();
await locked.getByText('That password didn’t open it').waitFor({ timeout: 30_000 });
await locked.screenshot({ path: `${out}/phone390-copy-locked.png` });
await locked.getByLabel('What is the password?').fill('café pier 5'.normalize('NFD'));
await locked.getByRole('button', { name: 'Open' }).click();
await complete(locked);
await sheet.locator('.sheet-corner').click();
log('the locked copy opens with its password only');

await ann.goto(`${BASE}/settings`);
await ann.getByRole('button', { name: 'Save a copy of your chats' }).click();
await sheet.getByText('1 photo, 1 file').waitFor({ timeout: 60_000 });
await sheet.getByRole('switch', { name: 'Photos and files' }).click();
const all = await openFile(await save('copy-all.html'));
await all.getByText(hello).waitFor();
await all.getByText('Photos and files left out: 2').waitFor();
assert.equal(await all.locator('img, a.file').count(), 0, 'no photos when turned off');
log('Settings saves every chat, without photos when they are off');

assert.deepEqual(errors, [], 'no page errors');
log('all save-a-copy checks passed');
await browser.close();
