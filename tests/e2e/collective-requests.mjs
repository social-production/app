// Collective service requests (ADR 0089) end to end at phone width. The two founders take a
// proposal to its Activity phase as a collective service (operations plan, votes), then vote requests on in
// + → Request settings (reason, Start vote, a Yes from Take part). Cleo, who isn't a member,
// sends a request from + New request; Bob (any member) opens the Requests tab → Plan request, which opens the
// activity wizard with the request filled in, and creates the activity with its role. Cleo's
// request reads Accepted; the planned activity waits for its role, and Ann takes it from her
// right rail's Project Activity row.
//   node tests/e2e/collective-requests.mjs http://localhost:4174 [screens dir]
import assert from 'node:assert/strict';
import { createActivity } from './activityWizard.mjs';
import { mkdirSync } from 'node:fs';

import { BASE, addPlan, browser, continueSteps, device, errors, log, rail, railShows, shots, signUp, reviewPlan } from './lib.mjs';
import { advanceTo, signInFounders, until, voteYes } from './event-flow.mjs';

const out = process.argv[3] ?? 'screens';
mkdirSync(out, { recursive: true });
const phone = { width: 390, height: 844 };
const stamp = Date.now().toString(36).slice(-5);
const title = `Bike co-op ${stamp}`;
const planTitle = `Thursday evenings ${stamp}`;
const ask = `Fix my flat ${stamp}`;

const { ann, bob } = await signInFounders(phone);
await ann.goto(`${BASE}/create/project`);
await ann.getByLabel(/^Title/).first().fill(title);
await ann.getByLabel('What do you propose?').fill('We fix bikes together.');
await continueSteps(ann, 3);
await ann.getByRole('button', { name: 'Publish proposal' }).click();
await ann.getByRole('heading', { name: title }).waitFor({ timeout: 120_000 });
const projectUrl = ann.url().split('?')[0];
await ann.getByRole('button', { name: /^Support/ }).click();
await bob.goto(projectUrl);
await bob.getByRole('heading', { name: title }).waitFor({ timeout: 120_000 });
await bob.getByRole('button', { name: 'Join project' }).click();
await bob.getByRole('button', { name: '2 members' }).waitFor({ timeout: 60_000 });
await bob.getByRole('button', { name: /^Support/ }).click();
await until(ann, () => ann.getByRole('button', { name: '2 members' }), 'the second member');
await advanceTo(ann, bob, 'Plan');
log('the founders moved the proposal to its Plan phase');

await ann.reload();
await ann.getByRole('tab', { name: /^(Take part|Participation)$/ }).click();
await addPlan(ann, 'Operations plan');
const wizard = ann.getByRole('dialog', { name: 'Operations plan' });
const nextPlan = () => wizard.getByRole('button', { name: 'Next', exact: true }).click();
await wizard.getByLabel(/^Title/).first().fill(planTitle);
await wizard.getByLabel(/^Description/).first().fill('Open the shed on Thursday evenings.');
await nextPlan(); // → plan type
await nextPlan(); // → location
await wizard.getByRole('textbox', { name: 'Place' }).fill('The shed');
await nextPlan(); // → requests (left off: the members vote them on below)
await nextPlan();
await wizard.getByLabel('Support it answers').fill('Both of us asked.');
await nextPlan();
await wizard.getByPlaceholder('Harvest Friday').fill('Open the shed');
await wizard.getByPlaceholder('What happens in this stage?').fill('Unlock and set out tools.');
await nextPlan();
await wizard.getByRole('button', { name: 'Propose plan' }).click();
await ann.locator('.plan-card', { hasText: planTitle }).waitFor({ timeout: 60_000 });

/** Rate every criterion "Support" and vote Yes; waits for `yes` votes on the card. */
async function assessPlan(page, yes) {
  await page.getByRole('tab', { name: /^(Take part|Participation)$/ }).click();
  await page.locator('.plan-card', { hasText: planTitle }).click();
  await reviewPlan(page);
  await page.locator('.plan-card', { hasText: `${yes} yes` }).waitFor({ timeout: 120_000 });
  await page.keyboard.press('Escape');
}
await assessPlan(ann, 1);
await until(bob, () => bob.locator('.plan-card', { hasText: planTitle }), 'the plan');
await assessPlan(bob, 2);
await until(bob, () => bob.locator('.plan-card.leading', { hasText: planTitle }), 'the plan to lead');
await advanceTo(ann, bob, 'Activity');
log('the operations plan made it a collective service as it reached Activity');

/** The Participation tab, reloaded until `name`'s button (or tab, `role` radio) shows; then
 * press it, and pick `item` from its menu when it is one (Add ▾). */
async function press(page, name, item = null, role = 'button') {
  for (let i = 0; i < 20; i++) {
    await page.goto(projectUrl);
    await page.getByRole('heading', { name: title }).waitFor({ timeout: 120_000 });
    await page.getByRole('tab', { name: /^(Take part|Participation)$/ }).click();
    const button = page.getByRole(role, { name, exact: typeof name === 'string' });
    if (await button.waitFor({ timeout: 10_000 }).then(() => true, () => false)) {
      await button.click();
      if (item) await page.getByRole('dialog').getByRole('button', { name: item }).click();
      return;
    }
  }
  throw new Error(`no "${name}" button`);
}

// The dock's ⋮ opens Request settings at once, also when Take part shows another phase.
await ann.goto(projectUrl);
await ann.getByRole('tab', { name: 'Take part' }).click();
await ann.locator('.phase-bar .segment', { hasText: 'Proposal' }).click();
await ann.getByRole('heading', { name: 'Proposal' }).first().waitFor({ timeout: 30_000 }).catch(() => {});
await ann.getByRole('tab', { name: 'Details' }).click();
await ann.getByRole('button', { name: 'More actions' }).click();
await ann.getByRole('menuitem', { name: 'Request settings' }).click();
await ann.getByRole('dialog', { name: 'Request settings' }).waitFor({ timeout: 5000 });
await ann.getByRole('dialog', { name: 'Request settings' }).getByRole('button', { name: 'Close' }).click();
log('Request settings opens from the project page, whatever phase shows');

// Requests start off (web's collective default); the members vote them on with a reason.
await press(ann, 'Add', /Request settings/);
const settings = ann.getByRole('dialog', { name: 'Request settings' });
await settings.getByLabel('Enable requests').check();
await settings.getByPlaceholder(/Explain why the request flow should change/).fill('People keep asking.');
await settings.getByRole('button', { name: 'Start vote' }).click();
await settings.waitFor({ state: 'hidden', timeout: 60_000 });
await bob.goto(projectUrl);
await voteYes(bob);
await bob.locator('.vote-sheet').getByText('Calendar and direct').first().waitFor({ timeout: 30_000 }).catch(() => {});
log('ann started the request settings vote and bob voted yes from Take part');
await press(ann, /^Requests/, null, 'radio');
await shots(ann, `${out}/phone390-requests-empty`);

const cleo = await device({ viewport: phone });
await signUp(cleo, `cleo${stamp}`);
await press(cleo, 'New request');
const composer = cleo.getByRole('dialog');
await composer.getByPlaceholder('Request title').waitFor({ timeout: 30_000 });
await shots(cleo, `${out}/phone390-request-sheet`);
await composer.getByPlaceholder('Request title').fill(ask);
await composer.locator('textarea').first().fill('The back tyre keeps going flat.');
await composer.getByRole('button', { name: 'Request', exact: true }).click();
await cleo.getByRole('radio', { name: /^Requests/, checked: true }).waitFor({ timeout: 120_000 });
await cleo.locator('.request-card-shell', { hasText: ask }).waitFor({ timeout: 60_000 });
log('cleo, not a member, sent a request');
await shots(cleo, `${out}/phone390-requests-mine`);

// Bob (any member) plans it: web's Plan request opens the activity wizard with it filled in.
const requestsTab = (page) => press(page, /^Requests/, null, 'radio');
await requestsTab(bob);
await shots(bob, `${out}/phone390-requests-tab`);
const card = bob.locator('.request-card-shell', { hasText: ask });
// The request's group chat reaches the members by gossip; a new chat can take minutes.
const asked = Date.now();
for (let i = 0; i < 60 && !(await card.count()); i++) {
  await requestsTab(bob);
  await card.waitFor({ timeout: 10_000 }).catch(() => {});
}
log(`the request reached bob after ${Math.round((Date.now() - asked) / 1000)} s`);
if (!(await card.count())) {
  await bob.screenshot({ path: `${out}/collective-requests-missing.png`, fullPage: true });
  log('bob sees:', await bob.locator('main').innerText().catch(() => 'no tab'));
  await bob.goto(`${BASE}/messages`);
  await bob.waitForTimeout(8000);
  log('bob messages:', await bob.locator('main').innerText().catch(() => 'no messages'));
}
// A highlighted request opens by itself; a click on its summary would fold it shut again.
if ((await card.getAttribute('open')) === null) await card.locator('summary').click();
await card.getByRole('button', { name: 'Plan request' }).waitFor({ timeout: 60_000 });
// ADR 0113: no conversation until someone plans it, and nobody declines (owner, 2026-12-10).
assert.equal(await card.getByRole('button', { name: 'Decline' }).count(), 0, 'no Decline');
assert.equal(await card.getByRole('link', { name: 'Open conversation' }).count(), 0, 'no chat yet');
await card.getByRole('button', { name: 'Plan request' }).click();
await bob.screenshot({ path: `${out}/phone390-collective-plan.png` });
assert.equal(await bob.getByPlaceholder('Activity title').inputValue(), ask);
// web's default time; the request's place, stage, "Service lead" role and details.
await createActivity(bob, {
  place: 'The shed',
  stage: true,
  beforeCreate: async () => {
    assert.match(await bob.locator('.activity-rev').innerText(), /Service lead/);
  },
});
const row = (page) => page.locator('.agenda-row', { hasText: ask });
await row(bob).waitFor({ timeout: 60_000 });
assert.match(await row(bob).locator('.agenda-chip').innerText(), /1 more needed/);
log('bob planned the request into an activity that waits for its role');

for (let i = 0; i < 20; i++) {
  await requestsTab(cleo);
  const mine = cleo.locator('.request-card-shell', { hasText: ask });
  if (await mine.getByText('Accepted', { exact: true }).waitFor({ timeout: 10_000 }).then(() => true, () => false)) break;
  if (i === 19) throw new Error("cleo's request never read Accepted");
}
await cleo.screenshot({ path: `${out}/phone390-collective-accepted.png` });
log("cleo's request reads Accepted");

// The planners' chat (ADR 0113): Bob opened it with Cleo; the holder chat stays out of Messages.
const cleoCard = cleo.locator('.request-card-shell', { hasText: ask });
const talk = cleoCard.getByRole('link', { name: 'Open conversation' });
for (let i = 0; i < 10 && !(await talk.count()); i++) {
  await requestsTab(cleo);
  await cleoCard.locator('summary').click();
  await talk.waitFor({ state: 'attached', timeout: 10_000 }).catch(() => {});
}
if (!(await talk.isVisible())) await cleoCard.locator('summary').click();
const chatUrl = `${BASE}${await talk.getAttribute('href')}`;
let opened = false;
for (let i = 0; i < 12 && !opened; i++) {
  await cleo.goto(chatUrl);
  opened = await cleo.locator('.chat-log').getByText(ask).first().waitFor({ timeout: 15_000 }).then(() => true, () => false);
}
if (!opened) {
  await bob.goto(chatUrl);
  await bob.waitForTimeout(15_000);
  log('bob sees the chat as:', await bob.locator('main').innerText().catch(() => '?'));
  await cleo.screenshot({ path: `${out}/collective-planners-missing.png` });
  log('cleo sees:', cleo.url(), await cleo.locator('main').innerText().catch(() => '?'));
  await bob.goto(`${BASE}/messages`);
  await bob.waitForTimeout(10_000);
  log('bob messages:', await bob.locator('main').innerText().catch(() => '?'));
  throw new Error("cleo never saw the planners' chat");
}
log("cleo's conversation is the planners' chat, opened with her request");
await cleo.goto(`${BASE}/messages`);
await cleo.getByText(ask).first().waitFor({ timeout: 60_000 });
assert.equal(await cleo.getByText(`Request · ${ask}`).count(), 0, 'the holder chat is hidden');

// Ann signs up from her right rail: the planned activity is an ordinary activity.
await ann.goto(projectUrl);
const activityRow = () => rail(ann).locator('.activity-row', { hasText: ask });
await railShows(ann, activityRow, 'the planned activity', 30_000);
await activityRow().locator('.activity-open-button').click();
const sheet = ann.getByRole('dialog', { name: ask });
await sheet.getByRole('button', { name: 'Join', exact: true }).click();
await sheet.getByRole('button', { name: 'Leave', exact: true }).waitFor({ timeout: 60_000 });
log('ann took the Service lead role from her rail');

// Bob's device adds Ann to the planners' chat when it next loads the service.
for (let i = 0; i < 20; i++) {
  await bob.goto(projectUrl);
  await bob.waitForTimeout(8000);
  await ann.goto(`${BASE}/messages`);
  if (await ann.getByText(ask).first().waitFor({ timeout: 15_000 }).then(() => true, () => false)) break;
  if (i === 19) throw new Error("ann never joined the planners' chat");
}
log("ann, who took a role, joined the planners' chat");

assert.deepEqual(errors, [], `page errors: ${errors.join('\n')}`);
await browser.close();
log('collective-requests: ok');
