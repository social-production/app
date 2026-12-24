// A final vote waits five seconds for Undo (ADR 0190): vote, undo, vote the other way, vote
// through two decisions in a row, and read both results back after a reload.
//   node tests/e2e/undo-votes.mjs http://localhost:4174
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';

import { BASE, browser, continueSteps, device, errors, log, phraseSignIn } from './lib.mjs';

const [one, two] = JSON.parse(readFileSync(new URL('./fixtures/dev-founders.json', import.meta.url)));
const title = `Seed library ${Date.now().toString(36).slice(-4)}`;
const out = process.env.E2E_OUT ?? 'screens';
mkdirSync(out, { recursive: true });

const ann = await device({ viewport: { width: 390, height: 844 } });
const bob = await device({ viewport: { width: 390, height: 844 } });
await Promise.all([phraseSignIn(ann, one.phrase.split(' ')), phraseSignIn(bob, two.phrase.split(' '))]);

await ann.goto(`${BASE}/create/project`);
await ann.getByLabel(/^Title/).first().fill(title);
await ann.getByLabel('What do you propose?').fill('Share seeds between gardens.');
await continueSteps(ann, 3);
await ann.getByRole('button', { name: 'Publish proposal' }).click();
await ann.getByRole('heading', { name: title }).waitFor({ timeout: 120_000 });
const url = ann.url().split('?')[0];
log(`project: ${url}`);
await bob.goto(url);
await bob.getByRole('button', { name: 'Join project' }).click({ timeout: 120_000 });
await bob.getByRole('button', { name: '2 members' }).waitFor({ timeout: 60_000 });
for (let i = 0; i < 40; i++) {
  await ann.goto(url);
  if (await ann.getByRole('button', { name: '2 members' }).waitFor({ timeout: 8000 }).then(() => true, () => false)) break;
}

// Two updates to vote on; proposing brings Ann's own Yes.
for (const body of ['First seeds are in.', 'Second shelf is up.']) {
  await ann.getByRole('button', { name: 'More actions' }).click();
  await ann.getByRole('menuitem', { name: 'Post an update' }).click();
  await ann.locator('.update-sheet textarea').fill(body);
  await ann.getByRole('button', { name: 'Send to vote' }).click();
  await ann.locator('.update-sheet').waitFor({ state: 'hidden', timeout: 60_000 });
}

const openCards = bob.locator('.history-shell .history-card.open');
for (let i = 0; ; i++) {
  await bob.goto(`${url}?tab=history`);
  await openCards.nth(1).waitFor({ timeout: 8000 }).catch(() => undefined);
  if ((await openCards.count()) === 2) break;
  if (i >= 40) throw new Error('both votes never showed');
}
const bar = bob.locator('.held-vote');

// The card: a wrong tap, undone.
const card = openCards.first();
assert.deepEqual(await card.locator('.answer').allInnerTexts(), ['No', 'Yes'], 'no first, yes second');
await card.getByRole('button', { name: 'No', exact: true }).click();
await bar.getByText('You voted No').waitFor();
await card.locator('.answer.mine', { hasText: 'You voted No' }).waitFor();
await bob.screenshot({ path: `${out}/undo-vote-390.png` });
await bar.getByRole('button', { name: 'Undo' }).click();
await card.getByRole('button', { name: 'No', exact: true, disabled: false }).waitFor();
assert.equal(await bar.count(), 0, 'the bar is gone');
await bob.waitForTimeout(6000);
await bob.reload();
await openCards.nth(1).waitFor({ timeout: 60_000 });
assert.equal(await bob.locator('.answer.mine').count(), 0, 'nothing was sent');
log('a vote was undone, and nothing was sent');

// The keyboard: Undo is under the fingers.
await card.getByRole('button', { name: 'No', exact: true }).focus();
await bob.keyboard.press('Enter');
await bar.getByRole('button', { name: 'Undo' }).and(bob.locator(':focus')).waitFor({ timeout: 3000 });
await bob.keyboard.press('Enter');
await card.getByRole('button', { name: 'Yes', exact: true, disabled: false }).waitFor();
log('the keyboard reaches Undo');

// Through both in the vote sheet, one after another: No on the first, Yes on the second. Each
// has to land on the decision that was on screen.
await bob.goto(url);
await bob.getByRole('button', { name: /^Vote: / }).click({ timeout: 60_000 });
const sheet = bob.locator('.vote-dock-root .overlay-sheet');
const onScreen = async () => ((await sheet.innerText()).includes('First seeds') ? 'First seeds' : 'Second shelf');
const firstShown = await onScreen();
await sheet.locator('.choice.no').click();
const secondShown = await onScreen();
assert.notEqual(firstShown, secondShown, 'it moved on at once');
await bob.screenshot({ path: `${out}/undo-vote-sheet-390.png` });
await bob.waitForTimeout(400);
assert.equal(await onScreen(), secondShown, 'and stays there while the list sorts itself');
await sheet.locator('.choice.yes').click();
await sheet.waitFor({ state: 'hidden' });
await bar.getByText('You voted Yes').waitFor();
// Reloading inside the five seconds must not lose the second vote.
await bob.goto(`${url}?tab=history`);
log(`voted No on "${firstShown}", Yes on "${secondShown}", then left the page at once`);

// Yes from both passes an update; one No of two stops it. Read what the network kept.
const kept = (text) => bob.locator('.history-shell .history-card', { hasText: 'Update decision' }).filter({ hasText: text });
// The device remembers a vote until the network has it, so nothing is left once both are in.
await bob.waitForFunction(
  () => !Object.keys(localStorage).some((key) => key.startsWith('held-vote:')),
  undefined,
  { timeout: 60_000 },
);
await bob.goto(`${url}?tab=history`);
await Promise.all([
  kept('2 yes, 0 no').waitFor({ timeout: 60_000 }),
  kept('1 yes, 1 no').waitFor({ timeout: 60_000 }),
]).catch(async (e) => {
  log(await bob.locator('.history-shell').innerText());
  throw e;
});
await bob.goto(url);
await bob.locator('.overview-update', { hasText: secondShown }).waitFor({ timeout: 60_000 });
log('after a reload both votes stand, each on its own decision');

assert.deepEqual(errors, [], 'no page errors');
log('undo-votes: ok');
await browser.close();
