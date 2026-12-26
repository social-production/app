// Produced batches (ADR 0142) end to end on a local seed node (scripts/dev-seed.sh), with the two
// dev founders: a proposal becomes a productive project through a production plan and a
// distribution plan that ticks "First come, first served", reaches Activity, and then
// founder one registers a batch from the calendar's Add menu, both confirm it by vote, and
// founder two asks for one and finds themselves on its list.
//   node tests/e2e/distribution.mjs http://localhost:4174 [screens]
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

import { addPlan, log, shots } from './lib.mjs';
import { advanceTo, approvePlan, createEvent, signInFounders } from './event-flow.mjs';

const out = process.env.E2E_OUT ?? process.argv[3] ?? 'screens';
mkdirSync(out, { recursive: true });
const stamp = Date.now().toString(36).slice(-4);
const title = `Veggie co-op ${stamp}`;
const item = `Veggie boxes ${stamp}`;

const takePart = (page) => page.getByRole('tab', { name: /^(Take part|Participation)$/ }).click();
const next = (wizard) => wizard.getByRole('button', { name: 'Next', exact: true }).click();

/** Fill the wizard's shared tail: who it answers, one stage, then propose it. */
async function finishPlan(page, wizard, planTitle) {
  await wizard.getByLabel('Support it answers').fill('Both members can come.');
  await next(wizard);
  await wizard.getByPlaceholder('Harvest Friday').fill('Pack the boxes');
  await wizard.getByPlaceholder('What happens in this stage?').fill('Wash, sort and pack.');
  await next(wizard); // → review
  await wizard.getByRole('button', { name: 'Propose plan' }).click();
  await page.locator('.plan-card', { hasText: planTitle }).waitFor({ timeout: 120_000 });
}

const { ann, bob } = await signInFounders({ width: 390, height: 844 });

/** Proposal → Plan with an approved production plan → Distribution Plan. */
async function toDistributionPlan() {
  const url = await createEvent(ann, bob, title, null, 'Grow vegetables and share the boxes.');
  log('founder one proposed it; founder two joined and supports it');

  await advanceTo(ann, bob, 'Plan');
  const production = `Weekly beds ${stamp}`;
  await ann.reload();
  await takePart(ann);
  await addPlan(ann, 'Production plan');
  const wizard = ann.getByRole('dialog', { name: 'Production plan' });
  await wizard
    .getByLabel(/^Title/)
    .first()
    .fill(production);
  await wizard
    .getByLabel(/^Description/)
    .first()
    .fill('Grow vegetables in the shared beds.');
  await next(wizard); // → plan type
  await next(wizard); // → location
  await wizard.getByRole('textbox', { name: 'Place' }).fill('Community garden');
  await next(wizard);
  await finishPlan(ann, wizard, production);
  await approvePlan(ann, bob, production);
  await advanceTo(ann, bob, 'Distribution Plan');
  log('the production plan passed; the project is in its Distribution Plan phase');
  return url;
}

/** A distribution plan that ticks first come, first served, approved → Activity. */
async function toActivity() {
  const sharing = `Boxes for all ${stamp}`;
  await ann.reload();
  await takePart(ann);
  await addPlan(ann, 'Distribution plan');
  const dist = ann.getByRole('dialog', { name: /distribution plan/i });
  await dist
    .getByLabel(/^Title/)
    .first()
    .fill(sharing);
  await dist
    .getByLabel(/^Description/)
    .first()
    .fill('Members ask for a box; first come, first served.');
  await next(dist); // → where
  await dist.getByRole('textbox', { name: 'Place' }).fill('Community garden');
  await next(dist); // → methods
  const methods = dist.getByRole('group', { name: 'Distribution methods' });
  await methods.getByRole('checkbox', { name: /First come, first served/ }).click();
  assert.equal(await methods.getByRole('checkbox', { checked: true }).count(), 1);
  await ann.screenshot({ path: `${out}/distribution-methods-390.png` });
  await next(dist);
  await finishPlan(ann, dist, sharing);
  await approvePlan(ann, bob, sharing);
  await advanceTo(ann, bob, 'Activity');
  log('the distribution plan passed; the project is in its Activity phase');
}

// DIST_URL resumes on a project an earlier run took to Activity.
const url = process.env.DIST_URL ?? (await toDistributionPlan());
log(`project: ${url}`);
if (process.env.DIST_URL) {
  await ann.goto(url);
  await bob.goto(url);
} else {
  await toActivity();
}

// The calendar's Add menu offers "Produced for distribution" now that a method is allowed.
await ann.reload();
await takePart(ann);
await ann.getByRole('button', { name: 'Add', exact: true }).click();
await ann.getByRole('button', { name: /Produced for distribution/ }).click();
const batch = ann.getByRole('dialog', { name: 'Produced for distribution' });
await batch.getByRole('textbox', { name: 'What', exact: true }).fill(item);
await batch.getByLabel('Amount').fill('3');
await batch.getByLabel('Unit').fill('boxes');
await shots(ann, `${out}/distribution-batch-390`);
// The page re-reads its stock every 30 s; that must not empty a half-filled form.
await ann.waitForTimeout(31_000);
assert.equal(await batch.getByRole('textbox', { name: 'What', exact: true }).inputValue(), item);
await batch.getByRole('button', { name: 'Propose' }).click();
await batch.waitFor({ state: 'hidden', timeout: 60_000 });
const row = (page) => page.locator('.stock-row', { hasText: item });
/** Batches sit behind Take part's Produced tab, which shows once the stock has loaded. */
const openProduced = (page) =>
  page.getByRole('radio', { name: /^Produced/ }).click({ timeout: 60_000 });
await openProduced(ann);
await row(ann).waitFor({ timeout: 120_000 });
log('founder one registered 3 boxes; they wait for a vote');

/** Open the batch's vote from its row: whoever registered it has voted Yes already; anyone
 * else votes Yes now. */
async function confirm(page, registered) {
  await row(page).locator('.stock-chip').click();
  const sheet = page.getByRole('dialog', { name: new RegExp(`Confirm: .*${item}`) });
  try {
    if (!registered) await sheet.locator('.choice-bar .choice.yes').click();
    // The deciding vote confirms it at once, and the sheet becomes the item's list.
    await sheet
      .getByRole('button', { name: /You voted Yes/ })
      .or(page.getByRole('dialog').getByRole('button', { name: 'I’d like one' }))
      .first()
      .waitFor({ timeout: 120_000 });
  } catch (e) {
    await page.screenshot({ path: `${out}/distribution-confirm-failed.png` });
    log('dialogs:', await page.getByRole('dialog').allInnerTexts());
    throw e;
  }
  await page.keyboard.press('Escape');
}
await confirm(ann, true);
/** Reload the Take part tab until `locator()` shows (gossip between the two nodes). */
async function reloadUntil(page, locator, what) {
  for (let i = 0; ; i++) {
    // The stock loads after the tab opens: give it time before reloading again.
    if (
      await locator()
        .first()
        .waitFor({ timeout: 15_000 })
        .then(
          () => true,
          () => false,
        )
    )
      return;
    if (i >= 20) throw new Error(`timed out waiting for ${what}`);
    await page.reload();
    await takePart(page);
    await openProduced(page);
  }
}
await bob.reload();
await takePart(bob);
await openProduced(bob);
await reloadUntil(bob, () => row(bob), 'the batch');
await confirm(bob, false);
log('both voted to confirm the batch');

// Once confirmed, founder two asks for one and is first on the list.
const ask = () => row(bob).getByRole('button', { name: 'I’d like one' });
await reloadUntil(bob, ask, 'the confirmed batch');
await ask().click();
await row(bob).locator('.stock-chip', { hasText: 'On the list' }).waitFor({ timeout: 120_000 });
await shots(bob, `${out}/distribution-stock-390`);
await row(bob).locator('.stock-open').click();
const list = bob.getByRole('dialog', { name: new RegExp(item) });
await list.getByRole('button', { name: 'Leave this list' }).waitFor({ timeout: 60_000 });
await shots(bob, `${out}/distribution-list-390`);
log(`founder two is on the list for ${item} (${url})`);
process.exit(0);
