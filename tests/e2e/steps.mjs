// Going back, going on and leaving (ADR 0192), in every kind of flow: the no or back side is on the
// left, no Cancel beside a ×, no "Continue", an untouched form closes at once, a typed one asks,
// and Discard and Keep writing do what they say.
//   node tests/e2e/steps.mjs http://localhost:4174
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';

import { BASE, browser, continueSteps, device, errors, log, onboarding, phraseSignIn, signUp } from './lib.mjs';

const [one] = JSON.parse(readFileSync(new URL('./fixtures/dev-founders.json', import.meta.url)));
const out = process.env.E2E_OUT ?? 'screens';
mkdirSync(out, { recursive: true });
const stamp = Date.now().toString(36).slice(-4);
const friend = `Friend${stamp}`;
const other = await device();
await signUp(other, friend); // Someone to put in a group: a fresh network has nobody.
await other.context().close();

/** What is wrong with the buttons on the screen now; a list of plain sentences. */
const wrongNow = (page) =>
  page.evaluate(() => {
    const seen = (el) => el.checkVisibility();
    const words = (el) => el.textContent.trim();
    const wrong = [];
    const layers = [...document.querySelectorAll('.overlay-root, .wizard-backdrop, .confirm-root')];
    const scope = layers.at(-1) ?? document.querySelector('main') ?? document.body;
    const buttons = [...scope.querySelectorAll('button')].filter(seen);
    if (buttons.some((b) => words(b) === 'Continue')) wrong.push('a button says Continue');
    const exits = buttons.filter((b) => words(b) === '×');
    if (scope.matches('.overlay-root, .wizard-backdrop') && exits.length !== 1)
      wrong.push(`${exits.length} × buttons`);
    if (exits.length && buttons.some((b) => words(b) === 'Cancel')) wrong.push('Cancel beside a ×');
    const rtl = document.documentElement.dir === 'rtl';
    for (const row of scope.querySelectorAll('.sheet-actions, .steps, .confirm-actions')) {
      const boxes = [...row.querySelectorAll('button')].filter(seen).map((b) => ({ b, r: b.getBoundingClientRect() }));
      for (const { b, r } of boxes) {
        if (r.left < 0 || r.right > innerWidth) wrong.push(`"${words(b)}" runs off the side`);
        if (r.height < 42) wrong.push(`"${words(b)}" is only ${r.height} px high`);
      }
      const main = boxes.find(({ b }) => b.matches('.sheet-submit, .go'));
      for (const { b, r } of boxes) {
        if (!main || b === main.b) continue;
        const gap = rtl ? r.left - main.r.right : main.r.left - r.right;
        if (gap < 7) wrong.push(`"${words(b)}" is not to the left of "${words(main.b)}" with a gap`);
      }
    }
    return wrong;
  });
const right = async (page, where) => assert.deepEqual(await wrongNow(page), [], where);

const top = (page) => page.locator('.overlay-root, .wizard-backdrop').last();
const exit = (page) => top(page).locator('.sheet-corner, .wizard-x').click();
const ask = (page) => page.getByRole('alertdialog', { name: 'Leave without finishing?' });
const gone = (locator) => locator.waitFor({ state: 'detached', timeout: 10_000 });

/** Leaves an open form four ways: untouched, then typed with ×, Keep writing, Escape, Discard. */
async function leaving(page, where, open, field) {
  await open();
  await right(page, where);
  assert.equal(await top(page).getByRole('button', { name: 'Back', exact: true }).count(), 0, `${where}: no Back first`);
  await exit(page);
  await gone(page.locator('.overlay-root, .wizard-backdrop'));
  assert.equal(await ask(page).count(), 0, `${where}: nothing typed, nothing asked`);

  await open();
  await field().fill('Half a thought');
  await exit(page);
  await ask(page).waitFor();
  await right(page, `${where}, asking`);
  await ask(page).getByRole('button', { name: 'Keep writing' }).click();
  await gone(ask(page));
  assert.equal(await field().inputValue(), 'Half a thought', `${where}: Keep writing keeps it`);
  await page.keyboard.press('Escape');
  await ask(page).waitFor();
  await page.keyboard.press('Escape');
  await gone(ask(page));
  assert.equal(await field().inputValue(), 'Half a thought', `${where}: Escape keeps it too`);
  await exit(page);
  await ask(page).getByRole('button', { name: 'Discard' }).click();
  await gone(page.locator('.overlay-root, .wizard-backdrop'));
  log(`${where}: closes, asks, keeps and discards`);
}

// Signing up: Back from the second step on, and it brings back what was typed.
const visitor = await device({ viewport: { width: 360, height: 640 } });
await onboarding(visitor);
await visitor.getByRole('tab', { name: 'Sign up' }).click();
await right(visitor, 'sign-up');
await visitor.getByLabel('Username').fill(`steps_${stamp}`);
await visitor.getByRole('button', { name: 'Next', exact: true }).click();
await visitor.locator('ol.grid li').first().waitFor();
await right(visitor, 'the 24 words');
await visitor.screenshot({ path: `${out}/steps-signup-360.png` });
await visitor.getByRole('button', { name: "I've written them down" }).click();
await right(visitor, 'checking the words');
await visitor.locator('.step-back').click();
await visitor.locator('ol.grid li').first().waitFor();
await visitor.locator('.step-back').click();
assert.equal(await visitor.getByLabel('Username').inputValue(), `steps_${stamp}`);
await visitor.context().close();
log('sign-up goes back a step at a time');

const page = await device({ viewport: { width: 360, height: 740 } });
await phraseSignIn(page, one.phrase.split(' '));

// Everything under Create. These are pages of their own, so leaving goes back to the feed.
const FLOWS = ['project', 'event', 'help-request', 'thread', 'community', 'channel'];
const firstField = () => top(page).locator('.sheet-fields').locator('input:not([type]), input[type="text"], textarea').first();
for (const width of [360, 1440]) {
  await page.setViewportSize({ width, height: 800 });
  for (const kind of FLOWS) {
    const open = async () => {
      await page.goto(`${BASE}/create/${kind}`);
      await firstField().waitFor({ timeout: 30_000 });
    };
    await leaving(page, `new ${kind} at ${width} px`, open, firstField);
  }
}
await page.setViewportSize({ width: 390, height: 844 });

// What was typed on the first step still counts on the second, also for the browser's own back.
const title = `Tool wall ${stamp}`;
await page.goto(BASE);
await page.locator('.shell[data-signed-in="true"]').waitFor({ timeout: 60_000 });
await page.goto(`${BASE}/create/project`);
await page.getByLabel(/^Title/).first().fill(title);
await page.getByLabel('What do you propose?').fill('Hang the tools where people see them.');
await continueSteps(page, 1);
await right(page, 'the second step');
await page.screenshot({ path: `${out}/steps-second-390.png` });
await exit(page);
await ask(page).getByRole('button', { name: 'Keep writing' }).click();
await top(page).getByRole('button', { name: 'Back', exact: true }).click();
assert.equal(await page.getByLabel(/^Title/).first().inputValue(), title, 'Back keeps the first step');
await page.evaluate(() => history.pushState(history.state, '', location.href));
await continueSteps(page, 3);
await right(page, 'the last step');
assert.equal(await top(page).getByRole('button', { name: 'Next', exact: true }).count(), 0, 'the last button is not Next');
await page.getByRole('button', { name: 'Publish proposal' }).click();
await page.getByRole('heading', { name: title }).waitFor({ timeout: 120_000 });
const url = page.url().split('?')[0];
log('steps keep what was typed, and the last button says what happens');

// On the project: a value and an update. Then feedback about the app.
const takePart = () => page.getByRole('tab', { name: /^(Take part|Participation)$/ }).click({ timeout: 60_000 });
await takePart();
await leaving(page, 'adding a value', () => page.getByRole('button', { name: 'Add value' }).click(), () => top(page).getByRole('textbox').first());
await page.goto(url);
await leaving(
  page,
  'an update',
  async () => {
    await page.getByRole('button', { name: 'More actions' }).click({ timeout: 30_000 });
    await page.getByRole('menuitem', { name: 'Post an update' }).click();
  },
  () => page.locator('.update-sheet textarea'),
);
await page.goto(`${BASE}/feedback`);
const addFeedback = () => page.getByRole('button', { name: /add feedback|new feedback/i }).first().click({ timeout: 30_000 });
await leaving(page, 'feedback', addFeedback, () => top(page).locator('input[type="text"]').first());

// The browser's own back button asks too, and Keep writing stays where you were.
await page.setViewportSize({ width: 1440, height: 900 });
await page.goto(BASE);
await page.locator('.shell[data-signed-in="true"]').waitFor({ timeout: 60_000 });
await page.getByRole('link', { name: 'Feedback' }).first().click();
await page.waitForURL(/\/feedback/);
await addFeedback();
const summary = top(page).locator('input[type="text"]').first();
await summary.fill('Half a thought');
await page.goBack();
await ask(page).getByRole('button', { name: 'Keep writing' }).click();
assert.equal(await summary.inputValue(), 'Half a thought');
assert.match(page.url(), /\/feedback/, 'still on the page');
await page.goBack();
await ask(page).getByRole('button', { name: 'Discard' }).click();
await gone(page.locator('.overlay-root'));
await page.setViewportSize({ width: 390, height: 844 });
log("the browser's back button asks as well");

// A new group: × at the top, Next, then Back beside Create group.
await page.goto(`${BASE}/messages`);
await page.getByRole('button', { name: 'New message' }).click({ timeout: 60_000 });
await page.getByRole('button', { name: 'New group' }).click();
await page.locator('button.person-row:not(.group-row)', { hasText: friend }).click({ timeout: 60_000 });
await page.getByRole('button', { name: 'Next', exact: true }).click();
await right(page, 'naming a group');
await page.screenshot({ path: `${out}/steps-group-390.png` });
await page.getByLabel('Group name').fill('Wall crew');
await page.getByRole('button', { name: 'Close', exact: true }).click();
await ask(page).getByRole('button', { name: 'Keep writing' }).click();
assert.equal(await page.getByLabel('Group name').inputValue(), 'Wall crew');
await page.locator('.step-back').click();
await page.getByText('1 selected').waitFor();
log('a new group goes back, on and out');

// Arabic: Back is on the right and the main button on the left.
await page.evaluate(() => localStorage.setItem('sp_language', 'ar'));
await page.goto(`${BASE}/create/project`);
await firstField().fill('جدار الأدوات');
await top(page).locator('textarea').first().fill('نعلق الأدوات.');
await top(page).locator('.step-next').click();
await top(page).locator('.step-back').waitFor();
await right(page, 'Arabic');
await page.screenshot({ path: `${out}/steps-arabic-390.png` });
log('Arabic mirrors the row');

assert.deepEqual(errors, []);
log('ALL OK');
await browser.close();
