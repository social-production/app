// Borrowing an item from where you see it, and a fund shared as a post (owner, 23 Dec 2026).
// Run after demo-assets.mjs has made its commons, with the same accounts file:
//   node tests/e2e/borrow.mjs http://localhost:4174 <accounts file>
// A second run on the same network borrows something else: ITEM=Wheelbarrow (nothing else may be booked on those days).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { BASE, browser, device, errors, log, phraseSignIn } from './lib.mjs';
import * as a from './demo/assets.mjs';

const file = process.argv[3];
const saved = JSON.parse(readFileSync(file, 'utf8'));
const url = JSON.parse(readFileSync(`${file}.assets.json`, 'utf8'));
const founders = JSON.parse(
  readFileSync(new URL('./fixtures/dev-founders.json', import.meta.url), 'utf8'),
);
const shots = process.env.E2E_OUT ?? 'screens';
const slow = { timeout: 60_000 };
const item = process.env.ITEM ?? 'Cordless drill';
const why = `Putting up a shelf ${Date.now().toString(36).slice(-4)}`;
const phone = { viewport: { width: 390, height: 844 } };
const words = (name) => saved.find((s) => s.name === name).phrase.split(' ');
const signedIn = async (phrase) => {
  const page = await device(phone);
  await phraseSignIn(page, phrase);
  return page;
};
const [priya, maya, tomas, sam, ann, bob] = await Promise.all([
  signedIn(words('priya_r')),
  signedIn(words('maya_k')),
  signedIn(words('tomas_b')),
  signedIn(words('sam_w')),
  signedIn(founders[0].phrase.split(' ')),
  signedIn(founders[1].phrase.split(' ')),
]);

/** Tap an item, then Borrow; the page may be the Commons page or a project's Commons tab. */
async function open(page, item) {
  // Requests for it are listed above the item itself.
  await page.locator('.thing-row', { hasText: item }).last().click(slow);
  const details = page.getByRole('dialog', { name: item });
  await details.getByRole('button', { name: 'Borrow', exact: true }).click(slow);
  return page.getByRole('dialog', { name: `Borrow ${item}` });
}

// 1. For herself, from the Commons page: she isn't a member of the group that keeps it.
await priya.goto(`${BASE}/assets`);
await priya.locator('.nat-tabs button', { hasText: 'Commons' }).click(slow);
const sheet = await open(priya, item);
await sheet.waitFor(slow);
await priya.screenshot({ path: `${shots}/borrow-1-sheet.png` });
await sheet.getByLabel('What it’s for (optional)').fill(why);
await sheet.getByRole('checkbox').check();
await sheet.getByRole('button', { name: 'Ask to borrow' }).click();
await priya.getByRole('dialog', { name: `Asked for ${item}` }).waitFor(slow);
await priya.screenshot({ path: `${shots}/borrow-2-asked.png` });
await priya.getByRole('button', { name: 'See it in Mine' }).click();
const mine = () => priya.locator('.mine-grid .thing-row', { hasText: item });
await mine().getByText('Waiting for a vote').waitFor(slow);
await priya.screenshot({ path: `${shots}/borrow-3-mine.png` });
log('asked for herself; it waits under Mine');

// Tapping it under "Needs attention" opens that thing, to read about it and vote, on the same tab
// (owner, 29 Dec 2026; it used to open Take part).
await a.assetsTab(tomas, url.manager);
await tomas.locator('.assets-tab .thing-row', { hasText: why }).first().locator('.thing-whole').click(slow);
const asked = tomas.getByRole('dialog', { name: item });
await asked.getByText(why).waitFor(slow);
await asked.getByText('Managed by').waitFor(slow);
await tomas.screenshot({ path: `${shots}/borrow-3b-needs-attention.png` });
await asked.getByRole('button', { name: 'Yes', exact: true }).click(slow);
assert.ok(await tomas.locator('.assets-tab').isVisible(), 'the Commons tab stays');
log('tapping it under Needs attention opens it, with No and Yes');

// 2. Only the group that keeps it is asked; it's a platform project, so founders vote too. Once enough
// have, it is decided, and whoever comes later finds no open vote.
const votes = [tomas, sam, maya, ann, bob].map((page) => a.voteAllYes(page, url.manager));
const voted = (await Promise.allSettled(votes)).filter((v) => v.status === 'fulfilled');
assert.ok(voted.length > 1, 'the group votes on it');
for (let i = 0; ; i++) {
  await priya.goto(`${BASE}/assets?tab=mine`);
  await mine().first().waitFor(slow);
  if (await mine().getByText('Booked').count()) break;
  assert.ok(i < 30, 'the loan was never booked');
  await priya.waitForTimeout(3000);
}
await priya.screenshot({ path: `${shots}/borrow-4-booked.png` });
log('the group voted: it is booked');

// 3. The group signs it out, and she signs that she has it, without being a member.
const handOver = async (page, button) => {
  const paper = page.getByRole('dialog', { name: `Hand-over: ${item}` });
  // The other side's signature takes a while to arrive on a busy local seed, so look again.
  for (let i = 0; ; i++) {
    await a.assetsTab(page, url.manager);
    const row = page.locator('.assets-tab .thing-row', { hasText: why }).first();
    await row.getByRole('button', { name: 'Hand-over' }).click({ timeout: 180_000 });
    const shown = await paper
      .getByRole('button', { name: button })
      .waitFor(slow)
      .then(
        () => true,
        () => false,
      );
    if (shown) break;
    assert.ok(i < 3, `never asked to "${button}"`);
  }
  if (await paper.getByRole('checkbox').count()) await paper.getByRole('checkbox').check();
  await page.screenshot({ path: `${shots}/borrow-5-${button.replace(/\W+/g, '-')}.png` });
  await paper.getByRole('button', { name: button }).click();
  await paper.waitFor({ state: 'hidden', ...slow });
};
await handOver(maya, 'Sign: sent');
await handOver(priya, 'Sign: received');
log('sent and received are signed');

// 4. For a project, from the keeper's own Commons tab.
await a.assetsTab(ann, url.manager);
const forProject = await open(ann, 'Seedlings');
await forProject.getByRole('radio', { name: 'My project' }).click();
const which = forProject.getByLabel('Which project or event?');
await which
  .locator('option', { hasText: 'Saturday working bee' })
  .first()
  .waitFor({ state: 'attached', ...slow });
const value = await which
  .locator('option', { hasText: 'Saturday working bee' })
  .first()
  .getAttribute('value');
await which.selectOption(value);
await forProject.getByLabel(/^How many/).fill('3');
await forProject.getByRole('checkbox').check();
await ann.screenshot({ path: `${shots}/borrow-6-project.png` });
await forProject.getByRole('button', { name: 'Ask to borrow' }).click();
await ann.getByRole('dialog', { name: 'Asked for Seedlings' }).waitFor(slow);
log('asked for a project, from the project that keeps it');

// 5. A fund shared as a post shows the fund: its bar and Donate, in the feed and on the post.
await a.assetsTab(sam, url.manager);
await sam
  .locator('.fund-cards li', { hasText: 'Box trailer' })
  .getByRole('button', { name: 'Donate' })
  .click(slow);
const donate = sam.getByRole('dialog').last();
// Sharing needs no donation, and nothing is posted before Post.
const text = `Chip in for the trailer ${Date.now().toString(36)}`;
await donate.getByRole('button', { name: 'Share', exact: true }).click(slow);
await donate.getByLabel('Your post').fill(text);
await sam.screenshot({ path: `${shots}/share-1-write.png` });
await donate.getByRole('button', { name: 'Post', exact: true }).click();
await donate.getByText('Your post is up').waitFor(slow);
assert.match(
  await donate.getByRole('link', { name: 'See your post' }).getAttribute('href'),
  /posts/,
);
await sam.screenshot({ path: `${shots}/share-2-posted.png` });
await donate.locator('.sheet-corner').click();
// Paying ends on a thank-you, which offers to say you gave.
await sam
  .locator('.fund-cards li', { hasText: 'Box trailer' })
  .getByRole('button', { name: 'Donate' })
  .click(slow);
await sam.screenshot({ path: `${shots}/share-3-give.png` });
await donate.getByRole('button', { name: /^Donate / }).click(slow);
await sam.screenshot({ path: `${shots}/share-4-pay.png` });
await donate.getByRole('button', { name: 'I’ve paid' }).click(slow);
await donate.getByText('Thank you!').waitFor(slow);
await sam.screenshot({ path: `${shots}/share-5-thanks.png` });
await donate.getByRole('button', { name: 'Share', exact: true }).click();
assert.match(await donate.getByLabel('Your post').inputValue(), /^I gave A?\$\d+ to Box trailer/);
await sam.screenshot({ path: `${shots}/share-6-gave.png` });
await donate.getByRole('button', { name: 'Back' }).click();
await donate.getByText('Thank you!').waitFor(slow);
await sam.keyboard.press('Escape');
log('a fund is shared with or without a donation, and says when it is done');
// People's posts show under Home.
const card = () => sam.locator('.personal-post-card', { hasText: text });
for (let i = 0; ; i++) {
  await sam.goto(BASE);
  await sam.getByText('Home', { exact: true }).first().click(slow);
  await card()
    .first()
    .waitFor({ timeout: 6000 })
    .catch(() => undefined);
  if (
    await card()
      .getByRole('button', { name: /Box trailer/ })
      .count()
  )
    break;
  assert.ok(i < 30, 'the shared fund never showed in the feed');
  await sam.waitForTimeout(3000);
}
assert.match(await card().innerText(), /Box trailer[\s\S]*of A?\$1,450/);
await card().scrollIntoViewIfNeeded();
await sam.screenshot({ path: `${shots}/borrow-7-feed.png` });
await card().getByRole('button', { name: 'Donate: Box trailer' }).click();
await sam.getByRole('dialog').getByRole('button', { name: 'Share', exact: true }).waitFor(slow);
await sam.keyboard.press('Escape');
// Tapping the words opens the post; the card's middle is the fund.
await card().getByText(text).click({ force: true });
await sam.waitForURL(/\/posts\//, slow);
await sam.getByRole('button', { name: 'Donate: Box trailer' }).waitFor(slow);
await sam.screenshot({ path: `${shots}/borrow-8-post.png` });
log('the shared fund shows its bar and Donate, in the feed and on the post');

assert.deepEqual(errors, [], 'no page errors');
log('borrow ok');
await browser.close();
