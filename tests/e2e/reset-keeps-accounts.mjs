// The reset of ADR 0198, rehearsed with real browsers: a seed node of the version before it, then this
// version on the same data folder, then the old one again. Everybody is still signed in as the same
// person with the same name, whichever way they come back, and going back finds everything.
//   git worktree add ../app-before <the commit that is live>     (npm ci and build-happ.sh there)
//   KEEP=/tmp/kept bash scripts/kept-seed.sh                      in ../app-before
//   node tests/e2e/reset-keeps-accounts.mjs http://localhost:4174 /tmp/kept <screenshots>
// It says when to stop the seed and the website and start them from the other folder. Then:
//   touch /tmp/kept/new        once /readyz answers from this version (and once more)
//   touch /tmp/kept/back       once it answers from the old one
import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';

import { BASE, browser, device, errors, keyOf, log, phraseSignIn, signedIn, signUp } from './lib.mjs';

const kept = process.argv[3] ?? '/tmp/kept';
const out = process.argv[4] ?? 'screens';
mkdirSync(out, { recursive: true });
const stamp = Date.now().toString(36).slice(-4);
const post = `Written before the reset ${stamp}`;
const later = `Written after the reset ${stamp}`;
const people = {};
process.on('uncaughtException', async (error) => {
  console.error(error);
  for (const [name, { page }] of Object.entries(people)) await page.screenshot({ path: `${out}/failed-${name}.png` }).catch(() => {});
  process.exit(1);
});

async function write(page, text) {
  await page.goto(BASE);
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await page.getByRole('menuitem', { name: /Post/ }).click();
  await page.getByLabel(/What's on your mind/).fill(text);
  await page.getByRole('button', { name: 'Publish post' }).last().click();
  await page.locator('.linked-body.detail', { hasText: text }).waitFor({ timeout: 120_000 });
  return page.url();
}

async function until(name) {
  log(`READY for: touch ${kept}/${name}`);
  while (!existsSync(`${kept}/${name}`)) await new Promise((r) => setTimeout(r, 1000));
}

/** The same person as before, with their name. */
async function same(page, who) {
  await signedIn(page);
  assert.equal(await keyOf(page), who.key, 'the same person');
  await page.goto(`${BASE}/profile`);
  await page.getByText(who.name).first().waitFor({ timeout: 90_000 });
}

// Ann keeps her page open, Bob closes his, Cara has a passkey, Dave only his words.
for (const name of ['ann', 'bob', 'cara', 'dave']) {
  const page = await device({ passkeys: name === 'cara' });
  const words = await signUp(page, `${name}_${stamp}`);
  people[name] = { page, words, name: `${name}_${stamp}` };
  if (name === 'cara') {
    await page.getByRole('button', { name: 'Save passkey' }).click();
    await page.getByRole('button', { name: 'Save passkey' }).waitFor({ state: 'hidden', timeout: 30_000 });
  }
  people[name].key = await keyOf(page);
}
const { ann, bob, cara, dave } = people;
const url = await write(ann.page, post);
await bob.page.goto('about:blank');
log('four accounts and a post');

await until('new');
await ann.page.goto(BASE);
await same(ann.page, ann);
await ann.page.screenshot({ path: `${out}/after-ann.png` });
log('Ann, whose page was open, is still signed in, with her name');
await bob.page.goto(BASE);
await same(bob.page, bob);
log('and Bob, who had closed his');
await cara.page.goto(BASE);
await same(cara.page, cara);
// Signing out and in again needs what the server knows of her passkey.
await cara.page.context().clearCookies();
await cara.page.evaluate(async () => {
  localStorage.clear();
  for (const { name } of await indexedDB.databases()) indexedDB.deleteDatabase(name);
});
await cara.page.goto(`${BASE}/onboarding`);
await cara.page.getByRole('tab', { name: 'Log in' }).click();
await cara.page.getByRole('button', { name: 'Log in with a passkey' }).click();
await signedIn(cara.page);
// An emptied browser offers the passkey again: a sheet over the feed.
await cara.page.evaluate(() => localStorage.setItem('sp-passkey-offer', 'dismissed'));
await cara.page.goto(BASE);
await same(cara.page, cara);
log('and Cara, also with her passkey');
const other = await device();
await phraseSignIn(other, dave.words);
await same(other, dave);
log('and Dave, with his 24 words in another browser');
await ann.page.goto(url);
await ann.page.waitForTimeout(8000);
assert.equal(await ann.page.getByText(post).count(), 0, 'what was written before stays behind');
await write(ann.page, later);
log('the old post stayed behind, and a new one can be written');

await until('back');
await ann.page.goto(url);
await ann.page.locator('.linked-body.detail', { hasText: post }).waitFor({ timeout: 180_000 });
await same(ann.page, ann);
await bob.page.goto(BASE);
await same(bob.page, bob);
const guest = await device();
for (let i = 0; ; i++) {
  await guest.goto(url);
  const there = guest.locator('.linked-body.detail', { hasText: post });
  if (await there.waitFor({ timeout: 10_000 }).then(() => true, () => false)) break;
  if (i > 20) throw new Error('signed out, the old post never came back');
}
log('going back: the old post is there again, for a guest too, and they are still signed in');
if (errors.length) log('page errors', errors);
await browser.close();
log('reset keeps accounts: ok');
