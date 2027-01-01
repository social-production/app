// Coming back to the app doesn't reload it (ADR 0176), against a local seed node (run it as
// described in accounts.mjs): after a while away the feed stays as it is, a new post waits behind
// "New posts", your place is kept, and a fresh start opens on the last feed before the connection.
//   node tests/e2e/coming-back.mjs http://localhost:4174 [screens dir]
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

import { BASE, browser, device, errors, log, shots, signedIn, signUp } from './lib.mjs';

const out = process.argv[3] ?? 'screens';
mkdirSync(out, { recursive: true });
const stamp = Date.now().toString(36).slice(-4);

async function post(page, body) {
  await page.goto(`${BASE}/create/post`);
  await signedIn(page);
  await page.locator('textarea').first().fill(body);
  await page.getByRole('button', { name: /^(Post|Publish post|Create post)$/ }).click();
  await page.waitForURL(/\/posts\//, { timeout: 120_000 });
}

/** The app hidden, then in front again as if `minutes` had passed. The clock jumps only while the
 * app works out how long it was away. */
const comeBack = (page, minutes) =>
  page.evaluate((ms) => {
    const show = (state) => {
      Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    };
    show('hidden');
    const now = Date.now;
    Date.now = () => now() + ms;
    show('visible');
    Date.now = now;
  }, minutes * 60_000);

/** Marks the feed's own elements, to tell whether any was thrown away and drawn again. */
const mark = (page) =>
  page.evaluate(() => {
    document.querySelector('.feed-page').dataset.mark = 'same';
    window.blanked = 0;
    new MutationObserver(() => {
      if (document.querySelector('.feed-page .skeleton-list')) window.blanked++;
    }).observe(document.body, { childList: true, subtree: true });
  });
const untouched = async (page, what) => {
  assert.equal(await page.locator('.feed-page[data-mark="same"]').count(), 1, `${what}: rebuilt`);
  assert.equal(await page.evaluate(() => window.blanked), 0, `${what}: showed loading rows`);
};

const cards = (page) => page.locator('.feed-page .stack > *');
const button = (page) => page.getByRole('button', { name: 'New posts' });

const ann = await device();
await signUp(ann, `ann_${stamp}`);
for (let i = 1; i <= 6; i++) await post(ann, `Post ${i} ${stamp}. ${'Seeds and soil. '.repeat(12)}`);
log('Ann wrote six posts');

const bob = await device({ viewport: { width: 390, height: 844 }, lastFeed: true });
await signUp(bob, `bob_${stamp}`);
// A new account's feed fills in as the index catches up: each start opens on the last feed, and
// what came since waits behind the button.
for (let i = 0; ; i++) {
  await bob.goto(BASE);
  const last = bob.getByText(`Post 6 ${stamp}`).first();
  await last.or(button(bob)).first().waitFor({ timeout: 20_000 }).catch(() => undefined);
  if (await button(bob).count()) await button(bob).click();
  if (await last.waitFor({ timeout: 5000 }).then(() => true, () => false)) break;
  assert.ok(i < 12, 'the posts reach the feed');
}
await mark(bob);
await bob.evaluate(() => scrollTo({ top: 500 }));
const before = await cards(bob).allInnerTexts();

await comeBack(bob, 20);
await bob.waitForTimeout(6000);
await untouched(bob, 'back with nothing new');
assert.equal(await button(bob).count(), 0, 'nothing new, no button');
assert.equal((await cards(bob).allInnerTexts()).length, before.length);
assert.equal(await bob.evaluate(() => Math.round(scrollY)), 500, 'the place is kept');
log('back after 20 minutes: same cards, same place');

await post(ann, `Fresh news ${stamp}`);
for (let i = 0; ; i++) {
  await comeBack(bob, 40 + 5 * i);
  if (await button(bob).waitFor({ timeout: 10_000 }).then(() => true, () => false)) break;
  assert.ok(i < 20, 'the button shows once the post is indexed');
}
await untouched(bob, 'back with a new post');
assert.equal(await bob.getByText(`Fresh news ${stamp}`).count(), 0, 'it waits behind the button');
assert.equal(await bob.evaluate(() => Math.round(scrollY)), 500, 'nothing moved');
await shots(bob, `${out}/new-posts`);
await button(bob).click();
await bob.getByText(`Fresh news ${stamp}`).first().waitFor({ timeout: 10_000 });
assert.equal(await bob.evaluate(() => Math.round(scrollY)), 0, 'from the top');
await untouched(bob, 'showing the new post');
assert.equal(await button(bob).count(), 0);
log('a new post waited behind the button, then came in');

// Away in another page, back to Home: the same feed, at once.
await bob.getByRole('link', { name: 'Notifications' }).first().click();
await bob.waitForURL('**/notifications');
await bob.goBack();
await bob.getByText(`Fresh news ${stamp}`).first().waitFor({ timeout: 1500 });
log('Home again: its cards at once');

// The tabs still switch on a feed that was left and came back (a real phone, 1 Jan 2027: stuck on Home).
for (const scope of ['Region', 'Global', 'Home']) {
  const tab = bob.locator('.feed-tablist').getByRole('tab', { name: scope });
  await tab.click();
  assert.equal(await tab.getAttribute('aria-selected'), 'true', `${scope} shows once tapped`);
}
await bob.getByText(`Fresh news ${stamp}`).first().waitFor({ timeout: 20_000 });
log('Region, Global and Home switch after coming back');

// Reloading asks for the newest posts: no button.
await post(ann, `Even fresher ${stamp}`);
for (let i = 0; ; i++) {
  await bob.reload();
  if (await bob.getByText(`Even fresher ${stamp}`).first().waitFor({ timeout: 8000 }).then(() => true, () => false)) break;
  assert.equal(await button(bob).count(), 0, 'a reload shows no button');
  assert.ok(i < 20, 'a reload brings the newest posts');
}
log('a reload brings the newest posts');

/** A signed-in person's bars, on a computer and on a phone: no "Sign in", and the + in its place. */
async function barsAreTheirs(when) {
  const size = bob.viewportSize();
  await bob.setViewportSize({ width: 1400, height: 900 });
  assert.equal(await bob.getByRole('button', { name: 'Sign in / Sign up' }).count(), 0, `${when}: no Sign in`);
  await bob.setViewportSize({ width: 390, height: 844 });
  await bob.locator('.mobile-bottom-nav').getByRole('button', { name: 'Create' }).waitFor({ timeout: 2000 });
  await bob.setViewportSize(size);
}

// A fresh start whose server never answers still opens on the last feed.
await bob.route('**/localhost:8080/**', (route) => route.abort());
await bob.routeWebSocket(/localhost:8080/, () => {});
await bob.goto(BASE);
await bob.getByText(`Fresh news ${stamp}`).first().waitFor({ timeout: 5000 });
assert.equal(await bob.locator('.shell[data-signed-in="true"]').count(), 0, 'before the connection');
await barsAreTheirs('before the connection');
log('a fresh start opens on the last feed');
// The app gives up on the server after about 7 s: the feed stays.
await bob.waitForTimeout(9000);
assert.ok(await bob.getByText(`Fresh news ${stamp}`).count(), 'offline: the last feed stays');
assert.equal(await bob.getByText("The feed didn't load").count(), 0);
await barsAreTheirs('offline');
log('offline: it stays');
await bob.unrouteAll();

assert.deepEqual(errors, []);
await browser.close();
log('coming-back: ok');
