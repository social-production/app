// The Activity tab lists what moderators merged after a vote (ADR 0184), against a local seed
// node with the dev founders. On the Network software (ADR 0126) founder one submits a pull
// request, both approve it, founder one records the merge, and a guest reads "… merged …" with
// the vote's numbers under Moderators › Activity, and opens the vote from there.
// Run it first on a fresh seed: other people active this week raise the votes a merge needs.
//   node tests/e2e/moderator-merges.mjs http://localhost:4174 [screens dir]
import assert from 'node:assert/strict';

import { BASE, browser, device, errors, log, shots } from './lib.mjs';
import { signInFounders } from './event-flow.mjs';

const out = process.argv[3];
const title = `Bigger map pins ${Date.now().toString(36).slice(-5)}`;
const { ann, bob } = await signInFounders({ width: 390, height: 844 });

// A founder opening #platform founds the Network software if there is none yet.
const card = (page) => page.locator('a', { hasText: 'Network software' }).first();
for (let i = 0; ; i++) {
  await ann.goto(`${BASE}/platform`);
  if (await card(ann).waitFor({ timeout: 10_000 }).then(() => true, () => false)) break;
  if (i >= 30) throw new Error('the Network software never showed on #platform');
}
await card(ann).click();
await ann.waitForURL(/\/projects\//);
const url = ann.url().split('?')[0];

/** Take part › Code, reloaded until `locator` shows. */
async function code(page, locator, what) {
  for (let i = 0; i < 40; i++) {
    await page.goto(url);
    await page.locator('.project-detail h1').waitFor({ state: 'attached', timeout: 60_000 });
    await page.getByRole('tab', { name: /^(Take part|Participation)$/ }).click();
    await page.getByRole('radio', { name: /^Code/ }).click({ timeout: 10_000 }).catch(() => {});
    if (await locator().waitFor({ timeout: 5_000 }).then(() => true, () => false)) return;
    await page.waitForTimeout(3000);
  }
  throw new Error(`timed out waiting for ${what}`);
}

for (const page of [ann, bob]) {
  await page.goto(url);
  await page.locator('.project-detail h1').waitFor({ state: 'attached', timeout: 60_000 });
  const join = page.getByRole('button', { name: /^Join/ });
  if (await join.count()) await join.first().click();
}
await code(ann, () => ann.getByRole('button', { name: 'Add', exact: true }), 'Add');
await ann.getByRole('button', { name: 'Add', exact: true }).click();
await ann.getByRole('dialog', { name: 'Add' }).getByRole('button', { name: /Pull request/ }).click();
const submit = ann.getByRole('dialog', { name: 'Submit pull request' });
const step = () => submit.getByRole('button', { name: 'Next' }).click();
await submit.getByPlaceholder('Pull request title').fill(title);
await step();
await submit.getByPlaceholder('PR number or ID').fill('#12');
await submit.getByPlaceholder('Pull request URL').fill('https://example.org/app/pull/12');
await step();
await submit.getByPlaceholder('What does this pull request change?').fill('Pins you can tap.');
await step();
await submit.getByRole('button', { name: 'Submit for approval' }).click();
await submit.waitFor({ state: 'hidden', timeout: 60_000 });
log('a founder submitted a pull request');

/** The pull request's card, then the button on it. */
async function act(page, name, what) {
  const button = () => page.locator('.pr-card', { hasText: title }).getByRole('button', { name });
  await code(page, button, what);
  await button().click();
}
for (const page of [ann, bob]) {
  await act(page, /^Vote$/, 'the vote');
  const sheet = page.getByRole('dialog', { name: title, exact: true });
  await sheet.locator('.choice-bar .choice.yes').click();
  await sheet.waitFor({ state: 'hidden', timeout: 60_000 });
}
await act(ann, /^Record merge$/, 'Record merge');
const merge = ann.getByRole('dialog', { name: 'Record the merge' });
await merge.getByLabel('Merge ID').fill('a1b2c3');
await merge.getByLabel('Merge link').fill('https://example.org/app/commit/a1b2c3');
await merge.getByRole('button', { name: 'Send to confirm' }).click();
await merge.waitFor({ state: 'hidden', timeout: 60_000 });
log('members approved it and a moderator recorded the merge');

const guest = await device({ viewport: { width: 390, height: 844 } });
const row = guest.locator('.board-acts li', { hasText: `merged “${title}”` });
for (let i = 0; ; i++) {
  await guest.goto(`${BASE}/platform?board=activity`);
  if (await row.waitFor({ timeout: 15_000 }).then(() => true, () => false)) break;
  if (i >= 20) throw new Error('the merge never showed under Activity');
}
assert.match(await row.innerText(), /Members voted 2 yes, 0 no · Today/);
if (out) await shots(guest, `${out}/6-merged-390`);
await row.getByRole('link', { name: 'See the vote' }).click();
await guest.waitForURL(/voteKind=pull_request_merge/);
log('a guest reads the merge and its vote under Activity');

assert.deepEqual(errors, []);
await browser.close();
log('moderator merges: ok');
