// What this browser keeps so that pages open at once (names met, the notifications, the pages read, the key it
// asks to be let in with) goes with the account: after signing out, and after deleting it (ADR 0202).
//   node tests/e2e/left-behind.mjs http://localhost:4174
// It signs up two test accounts and deletes one of them.
import assert from 'node:assert/strict';

import { BASE, browser, device, errors, keyOf, log, phraseSignIn, signOut, signUp } from './lib.mjs';
import { post } from './demo/social.mjs';

const stamp = Date.now().toString(36).slice(-5);
const [ann, bob] = [await device(), await device()];
const name = `ann${stamp}`;
const words = await signUp(ann, name);
await signUp(bob, `bob${stamp}`);
await ann.setViewportSize({ width: 1280, height: 900 }); // Settings is in the rail there.
const annKey = await keyOf(ann);
await post(bob, { text: `Lemons on the nature strip ${stamp}` });
const postUrl = bob.url();
const box = bob.getByRole('textbox', { name: 'Add a comment' });
await box.fill(`Take a bag ${stamp}`);
await box.press('Enter');
await bob.locator('.comment-card', { hasText: 'Take a bag' }).first().waitFor({ timeout: 60_000 });
await bob.waitForTimeout(5_000);
await bob.goto(`${BASE}/profile/${annKey}`);
await bob.getByRole('button', { name: `Follow ${name}` }).click({ timeout: 120_000 });
log('bob wrote a post with a comment, and followed ann');

const KEPT = ['sp_names', 'notification-copy:', 'project-page:', 'sp.resume', 'sp.account', 'feed-copy:'];
const kept = () =>
  ann.evaluate(async (all) => {
    const found = all.filter((k) => Object.keys(localStorage).some((key) => key.startsWith(k)));
    // What the server answered (ADR 0205).
    const answers = await new Promise((done) => {
      const opening = indexedDB.open('sp-answers', 1);
      opening.onupgradeneeded = () => opening.result.createObjectStore('answers');
      opening.onsuccess = () => {
        const count = opening.result.transaction('answers').objectStore('answers').count();
        count.onsuccess = () => (opening.result.close(), done(count.result));
      };
    });
    return answers > 0 ? [...found, 'answers'] : found;
  }, KEPT);

/** Look at everything that keeps a copy. */
async function lookAround() {
  await ann.goto(`${BASE}/notifications`);
  await ann.locator('.notification-card').first().waitFor({ timeout: 120_000 });
  await ann.goto(postUrl);
  await ann.getByText(`Take a bag ${stamp}`).waitFor({ timeout: 120_000 });
  await ann.goto(BASE);
  await ann.waitForFunction(
    () => ['sp_names', 'notification-copy:', 'sp.resume'].every((k) =>
      Object.keys(localStorage).some((key) => key.startsWith(k))),
    null,
    { timeout: 120_000 },
  );
  const here = await kept();
  assert.ok(here.includes('answers'), 'answers are kept while signed in');
  log('kept while signed in:', here.join(' '));
}

await lookAround();
await signOut(ann);
await ann.waitForTimeout(3_000);
assert.deepEqual(await kept(), [], 'nothing stays after signing out');
log('gone after signing out');

await phraseSignIn(ann, words);
await lookAround();
await ann.goto(`${BASE}/settings`);
await ann.locator('#settings-account').getByRole('button', { name: 'Delete account' }).click();
const ask = ann.getByRole('dialog', { name: 'Delete account' });
await ask.getByLabel('Type your name to confirm').fill(name);
await ask.getByRole('button', { name: 'Delete account' }).click();
await ann.locator('.deleting').waitFor({ timeout: 60_000 });
await ann.waitForFunction(() => !localStorage.getItem('sp.deleting-account'), null, { timeout: 200_000 });
await ann.locator('.shell[data-signed-in="false"]').waitFor({ timeout: 120_000 });
await ann.waitForTimeout(3_000);
assert.deepEqual(await kept(), [], 'nothing stays after deleting the account');
log('gone after deleting the account');

assert.deepEqual(errors, []);
await browser.close();
log('ok');
