// Safety steps on an activity (ADR 0170) at phone width: a dev founder's event reaches its
// Activity phase; the switch is off until she turns it on, and Next waits for the licence's
// name. The other founder sees the steps, can't join without the tick, and joins with it.
//   node tests/e2e/activity-safety.mjs http://localhost:4174 [screens dir]
// It needs the dev founders, so it runs only against a local seed node.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

import { createActivity } from './activityWizard.mjs';
import { advanceTo, approvePlan, createEvent, daysFromNow, filePlan, signInFounders } from './event-flow.mjs';
import { BASE, browser, errors, log } from './lib.mjs';

const out = process.argv[3] ?? 'screens';
mkdirSync(out, { recursive: true });
const stamp = Date.now().toString(36).slice(-5);
const title = `Shed build ${stamp}`;
const activity = `Put up the frame ${stamp}`;

const { ann, bob } = await signInFounders({ width: 390, height: 844 });
await bob.setViewportSize({ width: 390, height: 844 });
const projectUrl = await createEvent(ann, bob, title);
await advanceTo(ann, bob, 'Plan');
const range = [daysFromNow(0), daysFromNow(14)];
await filePlan(ann, { title: `Plan ${stamp}`, range, start: '00:00', finish: '23:59', place: 'The shed' });
await approvePlan(ann, bob, `Plan ${stamp}`);
await advanceTo(ann, bob, 'Activity');
log('an event in its Activity phase');

const takePart = async (page) => {
  await page.goto(projectUrl);
  await page.getByRole('heading', { name: title }).waitFor({ timeout: 120_000 });
  await page.getByRole('tab', { name: /^(Take part|Participation)$/ }).click();
};
const shot = (page, name) => page.screenshot({ path: `${out}/phone390-safety-${name}.png` });

await takePart(ann);
await ann.getByRole('button', { name: 'Add activity' }).click();
await createActivity(ann, {
  title: activity,
  place: 'The shed',
  role: 'Builder',
  note: 'Bring water.',
  onWho: async () => {
    const needs = ann.getByRole('switch', { name: 'This needs safety steps' });
    assert.equal(await needs.getAttribute('aria-checked'), 'false', 'off by default');
    await needs.scrollIntoViewIfNeeded();
    await shot(ann, 'off');
    await needs.click();
    const next = ann.getByRole('button', { name: 'Next', exact: true });
    assert.ok(await next.isDisabled(), 'nothing picked yet');
    await ann.getByRole('button', { name: 'Safety boots' }).click();
    await ann.getByRole('button', { name: 'Licence or ticket' }).click();
    assert.ok(await next.isDisabled(), 'the licence has no name yet');
    await ann.getByLabel('Which licence or ticket?').fill('White card');
    await shot(ann, 'on');
  },
  beforeCreate: () => shot(ann, 'review'),
});
const row = (page) => page.locator('.agenda-row', { hasText: activity });
await row(ann).waitFor({ timeout: 120_000 }).catch(async (e) => {
  await shot(ann, 'failed');
  throw e;
});
log('ann asked for boots and a white card');

for (let i = 0; ; i++) {
  await takePart(bob);
  if (await row(bob).waitFor({ timeout: 20_000 }).then(() => true, () => false)) break;
  if (i > 8) throw new Error('the activity never reached bob');
}
await row(bob).click();
const sheet = bob.getByRole('dialog', { name: activity });
await sheet.getByText('Safety boots, White card').waitFor();
await shot(bob, 'sheet');
await sheet.getByRole('button', { name: 'Join', exact: true }).click();
const popup = bob.getByRole('dialog', { name: 'Before you join, you’ll need' });
await popup.getByText('White card. Bring it with you.').waitFor();
const join = popup.getByRole('button', { name: 'Join', exact: true });
assert.ok(await join.isDisabled(), 'not without the tick');
await popup.getByRole('checkbox').check();
await shot(bob, 'join');
await join.click();
// Bob isn't in the event yet, so it asks that next; his tick is kept meanwhile.
await bob.getByRole('dialog', { name: /first\?/ }).getByRole('button', { name: 'Join and take the role' }).click();
await sheet.getByRole('button', { name: 'Leave', exact: true }).waitFor({ timeout: 90_000 }).catch(async (e) => {
  await shot(bob, 'failed');
  throw e;
});
log('bob ticked and joined');

assert.deepEqual(errors, [], 'no page errors');
log(`all safety checks passed (${BASE})`);
await browser.close();
