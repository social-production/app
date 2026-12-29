// The screens Google Play needs (docs/mockups/store-ready.html). The privacy policy, child safety
// rules and agreement open signed out; signing up needs both ticks; a person can be reported from
// their profile; and deleting an account empties the profile and takes down the person's thread and
// comment, carrying on after the page is closed in the middle.
//   node tests/e2e/delete-account.mjs http://localhost:4174 [screenshot dir]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { BASE, browser, device, errors, log, phraseSignIn, signUp, tagTestChannel } from './lib.mjs';

const [one] = JSON.parse(readFileSync(new URL('./fixtures/dev-founders.json', import.meta.url)));
const out = process.argv[3] ?? 'screens';
const stamp = Date.now().toString(36).slice(-4);
const title = `Leaving soon ${stamp}`;
const SIZES = [['360', 360, 740], ['390', 390, 844], ['desktop', 1280, 860]];

/** Pictures in every size, light and dark; nothing may be wider than the screen. */
async function everyLook(page, name) {
  for (const [size, width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme });
      await page.waitForTimeout(200);
      await page.screenshot({ path: `${out}/${name}-${size}-${colorScheme}.png` });
    }
    const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    assert.ok(fits, `${name} fits ${size}`);
  }
  await page.emulateMedia({ colorScheme: 'light' });
  await page.setViewportSize({ width: 390, height: 844 });
}

const ann = await device({ viewport: { width: 390, height: 844 } });
for (const [path, heading] of [
  ['/privacy', 'Privacy policy'],
  ['/child-safety', 'Child safety rules'],
  ['/agreement', 'Community agreement'],
]) {
  await ann.goto(BASE + path);
  await ann.getByRole('heading', { name: heading, level: 1 }).waitFor({ timeout: 60_000 });
  await everyLook(ann, path.slice(1));
}
log('the three texts open signed out');

const name = `leaver${stamp}`;
await signUp(ann, name);
await ann.goto(`${BASE}/settings`);
const key = (await ann.locator('#settings-account .key').first().innerText({ timeout: 60_000 })).trim();
await ann.goto(BASE);
await ann.getByRole('button', { name: 'Create', exact: true }).click();
await ann.getByRole('menuitem', { name: /Thread/ }).click();
await ann.getByLabel(/^Thread title/).fill(title);
await ann.getByLabel(/^Opening post/).fill('I may not stay.');
await ann.getByRole('button', { name: 'Next', exact: true }).click();
await tagTestChannel(ann);
await ann.getByRole('button', { name: 'Publish thread' }).click();
await ann.getByRole('heading', { name: title }).waitFor({ timeout: 120_000 });
const thread = ann.url().split('?')[0];
const composer = ann.getByLabel('Add a comment');
await composer.fill('Words of mine.');
await composer.press('Enter');
await ann.locator('.comment-card', { hasText: 'Words of mine' }).waitFor({ timeout: 120_000 });

const ben = await device({ viewport: { width: 390, height: 844 } });
await phraseSignIn(ben, one.phrase.split(' '));
await ben.goto(`${BASE}/profile/${key}`);
await ben.getByRole('button', { name: `More for ${name}` }).click({ timeout: 120_000 });
await ben.getByRole('menuitem', { name: `Report ${name}` }).click();
const sheet = ben.getByRole('dialog', { name: `Report ${name}` });
await sheet.getByText('[contact address]').waitFor();
await everyLook(ben, 'report-person');
await sheet.getByRole('button', { name: /Messages or calls/ }).click();
await ben.getByRole('dialog', { name: new RegExp(`Block ${name}`) }).waitFor();
log('a person can be reported from their profile');

await ann.goto(`${BASE}/settings`);
await ann.locator('#settings-rules').getByText('Child safety rules').waitFor({ timeout: 60_000 });
await ann.locator('#settings-account').getByRole('button', { name: 'Delete account' }).click();
const ask = ann.getByRole('dialog', { name: 'Delete account' });
await everyLook(ann, 'delete-ask');
await ask.getByLabel('Type your name to confirm').fill(name);
// Stop it in the middle: nothing can reach the server, then the page goes.
await ann.context().setOffline(true);
await ask.getByRole('button', { name: 'Delete account' }).click().catch(() => undefined);
await ann.context().setOffline(false);
const screen = ann.locator('.deleting');
await screen.waitFor({ timeout: 60_000 });
await ann.screenshot({ path: `${out}/deleting-390-light.png` });
await ann.goto(BASE);
log('interrupted, and opened again');
await ann.waitForFunction(() => !localStorage.getItem('sp.deleting-account'), null, { timeout: 200_000 });
await ann.waitForURL(/.*/, { timeout: 60_000 });
log('it carried on and closed the account');

await ben.goto(`${BASE}/profile/${key}`);
await ben.getByText('Deleted account').first().waitFor({ timeout: 120_000 });
// The seed makes its list of posts anew every 15 s; until then a profile can still show one.
const until = Date.now() + 60_000;
for (;;) {
  await ben.locator('.profile-feed-slot').waitFor({ state: 'attached' });
  await ben.waitForTimeout(2_000);
  if ((await ben.getByText(title).count()) === 0) break;
  assert.ok(Date.now() < until, 'the thread left the profile within a minute');
  await ben.reload();
  await ben.getByText('Deleted account').first().waitFor({ timeout: 60_000 });
}
await ben.screenshot({ path: `${out}/deleted-profile.png` });
await ben.goto(thread);
await ben.getByText(/was deleted|Deleted/).first().waitFor({ timeout: 60_000 });
assert.equal(await ben.getByText('Words of mine').count(), 0, 'the comment is gone');
log('others see an empty profile, no thread and no comment');

assert.deepEqual(errors, []);
await browser.close();
log('delete account ok');
