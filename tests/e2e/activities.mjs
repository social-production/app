// Activities and roles (ADR 0056) end to end at phone width, on an event in its Activity
// phase (a personal service shows web's slots there instead, ADR 0077). The dev founders
// (scripts/dev-seed.sh) move Ann's event there with a plan running from today for two
// weeks; Ann adds an activity with one Helper place on web's calendar; Bob (a new account)
// joins, takes the role (the row then reads Full), leaves it again; Ann's suggestion of Bob
// for the role shows on his sheet and he declines it (Ann is told). Event chats take
// photos since the same change: Bob sends one and Ann sees it load. Last, a two-minute
// activity Bob takes part in moves to Past activity, where he checks in and rates it.
//   node tests/e2e/activities.mjs http://localhost:4174 [screens dir]
// It needs the dev founders, so it runs only against a local seed node.
import assert from 'node:assert/strict';
import { createActivity, hhmm, soon } from './activityWizard.mjs';
import { mkdirSync } from 'node:fs';

import { BASE, browser, device, errors, log, signUp } from './lib.mjs';
import { advanceTo, approvePlan, createEvent, daysFromNow, filePlan, signInFounders } from './event-flow.mjs';

const out = process.argv[3] ?? 'screens';
mkdirSync(out, { recursive: true });
const phone = { width: 390, height: 844 };
const stamp = Date.now().toString(36).slice(-5);
const title = `Bike fixing ${stamp}`;
const activity = `Saturday repairs ${stamp}`;

const { ann, bob: voter } = await signInFounders(phone);
const projectUrl = await createEvent(ann, voter, title);
await advanceTo(ann, voter, 'Plan');
const planTitle = `Repair fortnight ${stamp}`;
const range = [daysFromNow(0), daysFromNow(14)];
await filePlan(ann, { title: planTitle, range, start: '00:00', finish: '23:59', place: 'The shed' });
await approvePlan(ann, voter, planTitle);
await advanceTo(ann, voter, 'Activity');
await voter.context().close();
log('the founders moved ann\'s event to Activity with a two-week plan');

/** Reload Notifications until a card with `text` shows (derived from the network). */
async function notified(page, text) {
  const card = page.locator('.notification-card', { hasText: text }).first();
  for (let i = 0; i < 20; i++) {
    await page.goto(`${BASE}/notifications`);
    await page.getByRole('heading', { name: 'Notifications' }).waitFor({ timeout: 60_000 });
    if (await card.waitFor({ timeout: 10_000 }).then(() => true, () => false)) return card;
  }
  throw new Error(`timed out waiting for a "${text}" notification`);
}

const takePart = async (page) => {
  await page.goto(projectUrl);
  await page.getByRole('heading', { name: title }).waitFor({ timeout: 120_000 });
  await page.getByRole('tab', { name: /^(Take part|Participation)$/ }).click();
};

await takePart(ann);
await ann.getByRole('button', { name: 'Add activity' }).click();
// The next hour, web's default time.
await createActivity(ann, {
  title: activity,
  place: 'The shed',
  role: 'Helper',
  maximum: 1,
  note: 'Fix brakes and chains.',
  beforeCreate: () => ann.screenshot({ path: `${out}/phone390-activity-review.png` }),
});
const row = (page) => page.locator('.agenda-row', { hasText: activity });
await row(ann).waitFor({ timeout: 60_000 });
assert.equal(await row(ann).locator('.agenda-chip').innerText(), '1 more needed');
await ann.screenshot({ path: `${out}/phone390-activity-agenda.png` });
log('ann added an activity; its row needs one more');

const bob = await device({ viewport: phone });
await signUp(bob, `bob${stamp}`);
await bob.goto(projectUrl);
await bob.getByRole('heading', { name: title }).waitFor({ timeout: 120_000 });
await bob.getByRole('button', { name: 'Join event' }).click();
await bob.getByRole('button', { name: '3 members' }).waitFor({ timeout: 60_000 });
for (let i = 0; ; i++) {
  await takePart(bob);
  if (await row(bob).waitFor({ timeout: 20_000 }).then(() => true, () => false)) break;
  if (i > 8) throw new Error('the activity never reached bob');
}
await row(bob).click();
const sheet = bob.getByRole('dialog', { name: activity });
await sheet.getByRole('button', { name: 'Join', exact: true }).click();
await sheet.getByRole('button', { name: 'Leave', exact: true }).waitFor({ timeout: 60_000 });
await sheet.getByText(/ · 1 of 1$/).waitFor();
await bob.screenshot({ path: `${out}/phone390-activity-sheet.png` });
await bob.keyboard.press('Escape');
assert.equal(await row(bob).locator('.agenda-chip').innerText(), 'Full');
log('bob took the helper role; the row reads Full');
await notified(ann, `took the "Helper" role in ${activity}`);
log('ann is told bob took the role');

await row(bob).click();
await sheet.getByRole('button', { name: 'Leave', exact: true }).click();
await sheet.getByRole('button', { name: 'Join', exact: true }).waitFor({ timeout: 60_000 });
await bob.keyboard.press('Escape');
log('bob left the role');

// Ann suggests Bob for the role; Bob sees it on his sheet and declines.
await takePart(ann);
await row(ann).click();
const annSheet = ann.getByRole('dialog', { name: activity });
await annSheet.getByRole('button', { name: 'Suggest', exact: true }).click();
await annSheet.getByPlaceholder('Search username').fill(`bob${stamp}`);
await annSheet.getByRole('button', { name: `bob${stamp}` }).click();
await annSheet.getByText(`Suggested · bob${stamp}`).waitFor({ timeout: 60_000 });
log('ann suggested bob');
for (let i = 0; ; i++) {
  await takePart(bob);
  await row(bob).click();
  if (await sheet.getByText(`Suggested · bob${stamp}`).waitFor({ timeout: 15_000 }).then(() => true, () => false)) break;
  if (i > 8) throw new Error('the suggestion never reached bob');
}
await notified(bob, `You've been suggested for Helper on ${activity}.`);
log('bob is told about the suggestion');
await takePart(bob);
await row(bob).click();
await sheet.getByRole('button', { name: 'Decline' }).click();
await sheet.getByText(`Suggested · bob${stamp}`).waitFor({ state: 'detached', timeout: 60_000 });
log('bob declined the suggestion');
await notified(ann, 'The person you suggested declined this role.');
log('ann is told bob declined');

// Photos in the event chat (ADR 0056 ride-along).
const png = Buffer.from(
  await bob.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 160, height: 120 });
    const g = canvas.getContext('2d');
    g.fillStyle = '#4a7c3f';
    g.fillRect(0, 0, 160, 120);
    return canvas.toDataURL('image/png').split(',')[1];
  }),
  'base64',
);
const caption = `Chain after ${stamp}`;
await bob.goto(`${projectUrl}?tab=chat`);
// The chat fills the phone down to its composer; it was a thin strip at the top (31 Dec 2026).
const composer = bob.getByRole('textbox', { name: 'Message members...' });
await composer.waitFor();
const { y, height } = await composer.boundingBox();
assert.ok(y + height > phone.height * 0.85, `the composer is at the bottom, not at ${Math.round(y)}`);
await bob.locator('input.attach-input[accept]').setInputFiles({ name: 'chain.png', mimeType: 'image/png', buffer: png });
await bob.locator('.attach-preview img').waitFor();
await composer.fill(caption);
await bob.getByRole('button', { name: 'Send', exact: true }).click();
await bob.locator('.chat-log').getByText('Sending…').waitFor({ state: 'detached', timeout: 120_000 });
const photoIn = (page) => page.locator('.chat-message', { hasText: caption }).locator('.message-photo');
for (let i = 0; ; i++) {
  await ann.goto(`${projectUrl}?tab=chat`);
  if (await photoIn(ann).waitFor({ timeout: 20_000 }).then(() => true, () => false)) break;
  if (i > 8) throw new Error('the photo never reached ann');
}
await ann.waitForFunction((el) => el.complete && el.naturalWidth > 0, await photoIn(ann).elementHandle(), {
  timeout: 120_000,
});
await ann.screenshot({ path: `${out}/phone390-event-chat-photo.png` });
log('bob sent a photo in the event chat; ann sees it');

// Past activity: a short activity ends; Bob checks in Completed and rates it 4 stars.
const quick = `Quick tune ${stamp}`;
// The wheels step in five minutes: the next mark two minutes away, for five minutes.
const start = soon(2);
const end = new Date(start.getTime() + 5 * 60_000);
await takePart(ann);
await ann.getByRole('button', { name: 'Add activity' }).click();
await createActivity(ann, {
  title: quick,
  start: hhmm(start),
  end: hhmm(end),
  place: 'The shed',
  role: 'Helper',
  note: 'A quick tune-up.',
});
const quickRow = (page) => page.locator('.agenda-row', { hasText: quick });
await quickRow(ann).waitFor({ timeout: 60_000 });
for (let i = 0; ; i++) {
  await takePart(bob);
  if (await quickRow(bob).waitFor({ timeout: 20_000 }).then(() => true, () => false)) break;
  if (i > 8) throw new Error('the short activity never reached bob');
}
await quickRow(bob).click();
const quickSheet = bob.getByRole('dialog', { name: quick });
await quickSheet.getByRole('button', { name: 'Join', exact: true }).click();
await quickSheet.getByRole('button', { name: 'Leave', exact: true }).waitFor({ timeout: 60_000 });
await bob.keyboard.press('Escape');
log('bob took a role in a five-minute activity');
await bob.waitForTimeout(Math.max(0, end.getTime() - Date.now()) + 5_000);
await takePart(bob);
await bob.getByRole('button', { name: /^Past sessions/ }).click();
await quickRow(bob).click();
await quickSheet.getByRole('button', { name: 'Completed', exact: true }).click();
await quickSheet.getByText('1/1 completed · 0 uncompleted').waitFor({ timeout: 60_000 });
await quickSheet.getByRole('button', { name: '4★' }).click();
await quickSheet.getByPlaceholder('Optional comment').fill('Smooth gears.');
await quickSheet.getByRole('button', { name: 'Save rating' }).click();
await quickSheet.getByText('4★ · 1 rating').waitFor({ timeout: 60_000 });
await bob.screenshot({ path: `${out}/phone390-activity-history.png` });
log('bob checked in and rated the past activity');

assert.deepEqual(errors, [], 'no page errors');
log('all activity checks passed');
await browser.close();
