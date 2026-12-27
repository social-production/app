// What the platform map found odd (PR #631), each kept fixed: nothing leaves, deletes or removes
// without asking, a button does what it says, and "Saved" means saved. Uses the sheet gallery
// (tests/sheets), so it needs no network and no seed node.
//   node tests/e2e/oddities.mjs                 all of them
//   ONLY=2,feedback node tests/e2e/oddities.mjs   those whose name has one of these words
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { chromium } from 'playwright';

import { config, ui, vite } from '../sheets/config.mjs';
import { serve } from '../sheets/run.mjs';
import borrowing from './oddities/borrowing.mjs';
import centred from './oddities/centred.mjs';
import deleting from './oddities/deleting.mjs';
import onePlace from './oddities/onePlace.mjs';
import updating from './oddities/updating.mjs';

const only = process.env.ONLY?.split(',');
execFileSync('npx', ['svelte-kit', 'sync'], { cwd: ui, stdio: 'ignore' });
const folder = mkdtempSync(join(tmpdir(), 'oddities-'));
const { build } = await vite();
await build(await config(folder));
const { url, stop } = await serve(folder);
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});

const tests = [];
const test = (name, run) => tests.push({ name, run });
const quiet = (page) => page.waitForTimeout(120);
const button = (at, name, exact = true) => at.getByRole('button', { name, exact });
const calls = (page, name) => page.evaluate((n) => window.calls.filter(([f]) => f === n).map(([, ...a]) => a), name);
const show = (page, id, state) =>
  page.evaluate(([i, s]) => ((window.calls = []), window.show(i, s)), [id, state]);
/** What a click asks first: its title; then `answer` is pressed. */
async function asked(page, answer) {
  const card = page.getByRole('alertdialog');
  await card.waitFor({ timeout: 3000 });
  const text = await card.innerText();
  await button(card, answer).click();
  await card.waitFor({ state: 'hidden' });
  return text;
}

test('1 a group has one Leave group, which asks', async (page) => {
  await show(page, 'chat-menu', 'menu');
  const items = await page.getByRole('menuitem').allInnerTexts();
  assert.deepEqual(items.filter((i) => /Delete|Leave|Hide/.test(i)).map((i) => i.trim()), ['Leave group']);
  await page.getByRole('menuitem', { name: 'Leave group' }).click();
  await quiet(page);
  assert.deepEqual(await calls(page, 'leave'), [], 'nothing left before the answer');
  await asked(page, 'Leave');
  assert.deepEqual(await calls(page, 'leave'), [['g1', false]]);
});

for (const [state, id, call] of [['one person’s', 'd1', 'setPrefs'], ['a project’s', 's1', 'setPublicPrefs']])
  test(`1 hiding a chat says what happens: ${state}`, async (page) => {
    await show(page, 'chat-menu', state);
    await page.getByRole('menuitem', { name: 'Hide chat' }).click();
    await quiet(page);
    assert.deepEqual(await calls(page, call), []);
    assert.match(await asked(page, 'Hide'), /until someone writes[^]*Nothing is deleted/);
    assert.deepEqual(await calls(page, call), [[id, { hidden: true }]]);
  });

test('2 the commons knows the Home area you added', async (page) => {
  await show(page, 'commons', 'things');
  await page.getByRole('tab', { name: 'Commons', exact: true }).waitFor();
  await quiet(page);
  assert.equal(await page.getByText(/Add your home area/).count(), 0, 'Fitzroy, Victoria is on the profile');
});

test('3 feedback, signed out, can be read and offers Sign in', async (page) => {
  await show(page, 'feedback-item', 'signed out');
  await page.getByRole('heading', { name: 'The map opens twice' }).waitFor({ timeout: 3000 });
  const link = page.getByRole('link', { name: 'Sign in', exact: true });
  assert.match(await link.getAttribute('href'), /^\/onboarding\?next=/);
});

/** The Home area sheet, with `query` typed in its field. */
async function homeArea(page, query) {
  await show(page, 'profile-settings', 'home area');
  const sheet = page.getByRole('dialog', { name: 'Home area' });
  await sheet.getByRole('textbox', { name: 'Search a place' }).fill(query);
  return sheet;
}
test('5 a Home area that was only typed isn’t called saved', async (page) => {
  const sheet = await homeArea(page, 'Fitzroy');
  const save = sheet.locator('.sheet-submit');
  assert.equal(await save.isDisabled(), true);
  assert.match(await save.innerText(), /Pick a place/);
  await sheet.getByText('Search, then pick a place from the list.').waitFor({ timeout: 1000 });
  await sheet.getByRole('textbox').press('Enter');
  await sheet.getByRole('button', { name: /^Fitzroy Tasmania/ }).waitFor();
  assert.equal(await save.isDisabled(), true, 'two match, so one has to be picked');
  await sheet.getByRole('button', { name: /^Fitzroy Victoria/ }).click();
  await save.click();
  assert.equal((await calls(page, 'saveProfile'))[0][0].home_area, 'Fitzroy, Victoria');
});
test('5 the only match is picked for you', async (page) => {
  const sheet = await homeArea(page, 'Brunswick');
  await sheet.getByRole('textbox').press('Enter');
  await button(sheet, 'Use Brunswick').click();
  assert.equal((await calls(page, 'saveProfile'))[0][0].home_area, 'Brunswick, Victoria');
});
test('5 words typed after picking undo the pick', async (page) => {
  const sheet = await homeArea(page, 'Brunswick');
  await sheet.getByRole('textbox').press('Enter');
  await button(sheet, 'Use Brunswick').waitFor();
  await sheet.getByRole('textbox').fill('Fitz');
  assert.equal(await sheet.locator('.sheet-submit').isDisabled(), true);
});

/** The Region feed's filters, near Fitzroy, with `query` typed in the place field. */
async function region(page, query) {
  await show(page, 'region-feed', 'open');
  const sheet = page.getByRole('dialog', { name: 'Show in Region' });
  await sheet.getByRole('textbox', { name: 'Place' }).fill(query);
  return { sheet, near: page.locator('.region-near') };
}
test('6 Near … names the place in use, not what is being typed', async (page) => {
  const { sheet, near } = await region(page, 'Fitz');
  assert.match(await near.innerText(), /Near Fitzroy/);
  await sheet.getByText('Search, then pick a place from the list.').waitFor({ timeout: 1000 });
  await button(sheet, 'Show results').click();
  assert.match(await near.innerText(), /Near Fitzroy/);
  await near.click();
  assert.equal(await sheet.getByRole('textbox', { name: 'Place' }).inputValue(), 'Fitzroy');
});
test('6 the only match becomes the place', async (page) => {
  const { sheet, near } = await region(page, 'Brunswick');
  await sheet.getByRole('textbox', { name: 'Place' }).press('Enter');
  await near.getByText('Brunswick').waitFor({ timeout: 2000 });
  assert.equal((await calls(page, 'regionFeed')).length, 1, 'the feed asks for what is near it');
});

test('7 starting one from Discover offers both kinds and keeps the name', async (page) => {
  await show(page, 'discover', 'typed');
  const href = (name) => page.getByRole('link', { name }).getAttribute('href', { timeout: 2000 });
  assert.equal(await href('Create the channel “Seed swap”'), '/create/channel?name=Seed%20swap');
  assert.equal(await href('Create the community “Seed swap”'), '/create/community?name=Seed%20swap');
  await show(page, 'create-scope', 'named');
  assert.equal(await page.getByRole('textbox').first().inputValue(), 'Seed swap');
});

test('8 a photo on a project chat’s page goes to that photo', async (page) => {
  await show(page, 'public-chat', 'chat');
  await page.getByText('Message 39', { exact: true }).first().waitFor();
  await button(page, 'About Community kitchen').first().click();
  await page.getByRole('tab', { name: 'Media' }).click();
  await button(page, 'Show garden.png in the chat').click();
  await page.locator('.chat-about').waitFor({ state: 'hidden' });
  await page.locator('.flash', { hasText: 'Look at this' }).waitFor({ timeout: 3000 });
});

for (const agreed of [borrowing, onePlace, deleting, updating, centred]) agreed(test, { show, button, calls });

test('14 the Region filters have one Order', async (page) => {
  await show(page, 'region-feed', 'open');
  assert.equal(await page.getByRole('heading', { name: 'Order', exact: true }).count(), 1);
});

test('found: removing someone from a group asks', async (page) => {
  await show(page, 'group-info', 'member menu');
  await page.getByRole('menuitem', { name: 'Remove from group' }).click();
  await quiet(page);
  assert.deepEqual(await calls(page, 'removeMember'), []);
  await asked(page, 'Remove');
  assert.equal((await calls(page, 'removeMember')).length, 1);
});
test('found: Leave group on the group’s page asks the same question', async (page) => {
  await show(page, 'group-info', 'member');
  await button(page, 'Leave group').click();
  assert.match(await asked(page, 'Leave'), /Leave this group\?/);
  assert.equal((await calls(page, 'leave')).length, 1);
});
test('found: leaving a channel or community asks', async (page) => {
  await show(page, 'scope-header', 'channel');
  await button(page, 'Leave garden-crew').click();
  await quiet(page);
  assert.deepEqual(await calls(page, 'toggleJoin'), []);
  await asked(page, 'Leave');
  assert.equal((await calls(page, 'toggleJoin')).length, 1);
});
test('found: cancelling your request asks', async (page) => {
  await show(page, 'my-requests', 'list');
  await page.locator('.collapse-toggle').click();
  await button(page, 'Cancel request').click();
  await quiet(page);
  assert.deepEqual(await calls(page, 'decide'), []);
  await asked(page, 'Cancel request');
  assert.equal((await calls(page, 'decide'))[0][1], 'cancelled');
});
test('found: removing your cover asks', async (page) => {
  await show(page, 'edit-profile', 'with a cover');
  await button(page, 'Remove').click();
  await quiet(page);
  assert.deepEqual(await calls(page, 'removeCover'), []);
  await asked(page, 'Remove');
  assert.equal((await calls(page, 'removeCover')).length, 1);
});
test('19 the menu calls Request settings what they are', async (page) => {
  await show(page, 'project-menu', 'service');
  await page.getByRole('menuitem', { name: 'Request settings' }).waitFor({ timeout: 1000 });
});
test('found: removing your photo asks', async (page) => {
  await show(page, 'profile-settings', 'with a photo');
  await button(page, 'Remove photo').click();
  await quiet(page);
  assert.deepEqual(await calls(page, 'saveProfile'), []);
  await asked(page, 'Remove');
  assert.equal((await calls(page, 'saveProfile'))[0][0].avatar, null);
});
test('found: Copied is said only when it was copied', async (page) => {
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('blocked')) } }));
  await show(page, 'feedback-item', 'signed in');
  await button(page, 'Share').click();
  await quiet(page);
  assert.equal(await page.getByText('Copied', { exact: true }).count(), 0);
  await page.getByText('Copy failed').waitFor({ timeout: 1000 });
});

const run = tests.filter(({ name }) => !only || only.some((o) => name.includes(o)));
let failed = 0;
const waiting = [...run];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let t = waiting.shift(); t; t = waiting.shift()) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const broken = [];
    page.on('pageerror', (e) => broken.push(e.message));
    try {
      await page.goto(url);
      await page.waitForFunction(() => window.ready);
      await t.run(page);
      assert.deepEqual(broken, []);
      console.log(`✓ ${t.name}`);
    } catch (e) {
      failed++;
      console.error(`✗ ${t.name}\n    ${e.message.split('\n').slice(0, 6).join('\n    ')}${broken.length ? `\n    ${broken}` : ''}`);
    }
    await context.close();
  }
}));
await browser.close();
stop();
rmSync(folder, { recursive: true });
console.log(`${run.length - failed} of ${run.length} oddities stay fixed`);
process.exit(failed ? 1 : 0);
