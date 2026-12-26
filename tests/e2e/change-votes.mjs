// A vote can be changed until it is decided (ADR 0191): vote on a card, change it, undo a change,
// change it in the vote sheet, and see it locked once somebody else's vote decides it.
//   node tests/e2e/change-votes.mjs http://localhost:4174
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';

import { BASE, browser, continueSteps, device, errors, log, phraseSignIn, signUp } from './lib.mjs';

const [one, two] = JSON.parse(readFileSync(new URL('./fixtures/dev-founders.json', import.meta.url)));
const stamp = Date.now().toString(36).slice(-4);
const title = `Bike shed ${stamp}`;
const out = process.env.E2E_OUT ?? 'screens';
mkdirSync(out, { recursive: true });

const phone = { viewport: { width: 390, height: 844 } };
const [ann, bob, cat] = await Promise.all([device(phone), device(phone), device(phone)]);
await Promise.all([
  phraseSignIn(ann, one.phrase.split(' ')),
  phraseSignIn(bob, two.phrase.split(' ')),
  signUp(cat, `Cat ${stamp}`),
]);

await ann.goto(`${BASE}/create/project`);
await ann.getByLabel(/^Title/).first().fill(title);
await ann.getByLabel('What do you propose?').fill('A dry place for bikes.');
await continueSteps(ann, 3);
await ann.getByRole('button', { name: 'Publish proposal' }).click();
await ann.getByRole('heading', { name: title }).waitFor({ timeout: 120_000 });
const url = ann.url().split('?')[0];
log(`project: ${url}`);
for (const page of [bob, cat]) {
  await page.goto(url);
  await page.getByRole('button', { name: 'Join project' }).click({ timeout: 120_000 });
}

/** Open `page` on `at` until `there` shows. */
async function reach(page, at, there, what) {
  for (let i = 0; i < 40; i++) {
    await page.goto(at);
    if (await there.waitFor({ timeout: 8000 }).then(() => true, () => false)) return;
  }
  throw new Error(`never showed: ${what}`);
}
await reach(ann, url, ann.getByRole('button', { name: '3 members' }), 'three members');

await ann.getByRole('button', { name: 'More actions' }).click();
await ann.getByRole('menuitem', { name: 'Post an update' }).click();
await ann.locator('.update-sheet textarea').fill('The roof is on.');
await ann.getByRole('button', { name: 'Send to vote' }).click();
await ann.locator('.update-sheet').waitFor({ state: 'hidden', timeout: 60_000 });

const history = `${url}?tab=history`;
const card = (page) => page.locator('.history-shell .history-card', { hasText: 'Update decision' });
const count = (page, text) => card(page).filter({ hasText: text });
const said = (page, words) => card(page).locator('.answer.mine', { hasText: words });
const bar = (page) => page.locator('.held-vote');
const sent = (page) =>
  page.waitForFunction(
    () => !Object.keys(localStorage).some((key) => key.startsWith('held-vote:')),
    undefined,
    { timeout: 60_000 },
  );
const note = 'You can change your vote until it’s decided.';

await reach(bob, history, count(bob, '1 yes, 0 no'), 'the update to vote on');
assert.equal(await card(bob).getByText(note).count(), 0, 'nothing to change yet');
await card(bob).getByRole('button', { name: 'No', exact: true }).click();
await said(bob, 'You voted No').waitFor();
await card(bob).getByText(note).waitFor();
await sent(bob);
await count(bob, '1 yes, 1 no').waitFor({ timeout: 60_000 });
await bob.screenshot({ path: `${out}/change-vote-390.png` });
log('bob voted no, and the card says he can change it');

// Change it, then take the change back within the five seconds.
await card(bob).getByRole('button', { name: 'Yes', exact: true }).click();
await bar(bob).getByText('You voted Yes').waitFor();
await said(bob, 'You voted Yes').waitFor();
await bar(bob).getByRole('button', { name: 'Undo' }).click();
await said(bob, 'You voted No').waitFor();
await bob.waitForTimeout(6000);
await reach(bob, history, count(bob, '1 yes, 1 no'), 'the vote as it was');
await said(bob, 'You voted No').waitFor();
log('a change was undone: his no stands');

// Change it in the sheet, for real.
await card(bob).locator('.history-toggle').click();
const sheet = bob.locator('.vote-dock-root .overlay-sheet');
await sheet.getByText(note).waitFor();
await sheet.getByRole('button', { name: 'You voted No' }).waitFor();
await bob.waitForTimeout(600); // the sheet has slid in
await bob.screenshot({ path: `${out}/change-vote-sheet-390.png` });
await sheet.locator('.choice.yes').click();
await said(bob, 'You voted Yes').waitFor();
await sent(bob);
await count(bob, '2 yes, 0 no').waitFor({ timeout: 60_000 });
await reach(cat, history, count(cat, '2 yes, 0 no'), 'the changed vote');
log('bob changed his vote to yes, and cat sees two yes');

// Cat's vote decides it, and then the votes are locked.
await card(cat).getByRole('button', { name: 'No', exact: true }).click();
await sent(cat);
await reach(bob, history, count(bob, 'Passed'), 'the result');
await count(bob, '2 yes, 1 no').waitFor({ timeout: 60_000 });
assert.equal(await card(bob).locator('.answer').count(), 0, 'nothing left to change');
log('cat decided it: passed with two yes and one no, and nobody can change it now');

assert.deepEqual(errors, [], 'no page errors');
log('change-votes: ok');
await browser.close();
