// "Sign in to take part" (ADR 0204): someone signed out presses everything that needs an account.
// Each time the sheet opens over the page they are on; nothing claims they voted, and nothing
// fails. Then Log in and Sign up bring them back to the same page, tab and open sheet.
//   node tests/e2e/sign-in-prompt.mjs http://localhost:4174 <accounts file>
// Run it after demo-assets.mjs, with the same accounts file (the commons and holding bodies it
// made); it makes its own event, thread and suggestion as the dev founders, on a local seed.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

import { createActivity } from './activityWizard.mjs';
import { advanceTo, approvePlan, createEvent, daysFromNow, filePlan, signInFounders } from './event-flow.mjs';
import { helpRequest } from './demo/social.mjs';
import { agreeIfAsked, BASE, browser, device, errors, log, tagTestChannel, TEST_CHANNEL } from './lib.mjs';
import { makeService } from './serviceFlow.mjs';

const file = process.argv[3];
const people = JSON.parse(readFileSync(file, 'utf8'));
const commons = JSON.parse(readFileSync(`${file}.assets.json`, 'utf8'));
const here = (url) => BASE + new URL(url).pathname;
const out = process.env.E2E_OUT ?? 'screens';
mkdirSync(out, { recursive: true });
const stamp = Date.now().toString(36).slice(-5);
const slow = { timeout: 60_000 };
const sizes = { 360: { width: 360, height: 740 }, 390: { width: 390, height: 844 }, 1920: { width: 1920, height: 1080 } };

// ---- What there is to press -------------------------------------------------------------------
// MADE=<file>: kept there, so a second run on the same network makes nothing.
async function make() {
  const { ann, bob } = await signInFounders(sizes[390]);
  const title = `Shed build ${stamp}`;
  const activity = `Put up the frame ${stamp}`;
  const event = here(await createEvent(ann, bob, title));
  await advanceTo(ann, bob, 'Plan');
  const range = [daysFromNow(0), daysFromNow(14)];
  await filePlan(ann, { title: `Plan ${stamp}`, range, start: '00:00', finish: '23:59', place: 'The shed' });
  await approvePlan(ann, bob, `Plan ${stamp}`);
  await advanceTo(ann, bob, 'Activity');
  await ann.goto(`${event}?tab=participation`);
  await ann.getByRole('button', { name: 'Add activity' }).click(slow);
  await createActivity(ann, { title: activity, place: 'The shed', role: 'Builder', note: 'Bring water.' });
  await ann.locator('.agenda-row', { hasText: activity }).waitFor(slow);
  await ann.goto(event);
  await ann.getByRole('button', { name: 'More actions' }).click(slow);
  await ann.getByRole('menuitem', { name: 'Post an update' }).click();
  await ann.locator('.update-sheet textarea').fill('The timber is here.');
  await ann.getByRole('button', { name: 'Send to vote' }).click();
  await ann.locator('.update-sheet').waitFor({ state: 'hidden', ...slow });
  log('an event with an activity and a vote');

  await ann.goto(BASE);
  await ann.getByRole('button', { name: 'Create', exact: true }).click();
  await ann.getByRole('menuitem', { name: /Thread/ }).click();
  await ann.getByLabel(/^Thread title/).fill(`Seeds ${stamp}`);
  await ann.getByLabel(/^Opening post/).fill('Share what grew well last year.');
  await ann.getByRole('button', { name: 'Next', exact: true }).click();
  await tagTestChannel(ann);
  await ann.getByRole('button', { name: 'Publish thread' }).click();
  await ann.waitForURL(/\/threads\//, { timeout: 120_000 });
  const thread = here(ann.url());
  await ann.getByLabel('Add a comment').fill('Tomatoes did best for me.');
  await ann.getByLabel('Add a comment').press('Enter');
  await ann.locator('.comment-card', { hasText: 'Tomatoes did best' }).waitFor(slow);

  await ann.goto(`${BASE}/feedback`);
  await ann.locator('.feedback-fab').click(slow);
  await ann.getByRole('dialog').getByRole('textbox').first().fill(`Dark tiles ${stamp}`);
  await ann.getByRole('dialog').getByRole('textbox').last().fill('It would help on a computer.');
  await ann.getByRole('dialog').locator('.sheet-submit').click();
  await ann.getByText(`Dark tiles ${stamp}`).first().click(slow);
  await ann.waitForURL(/\/feedback\/.+/);
  const suggestion = here(ann.url());

  const help = here(
    await helpRequest(ann, {
      ...{ title: `Lift to the station ${stamp}`, text: 'Friday morning.', place: 'The gate' },
      ...{ tag: TEST_CHANNEL, roles: [['Driver', 'A car with a big boot.']] },
    }),
  );
  const service = here(await makeService(ann, bob, { title: `Bike repairs ${stamp}`, planTitle: `Weekend repairs ${stamp}` }));
  log('a request for help with a role, and a service that takes requests');
  await ann.context().close();
  await bob.context().close();
  log('a thread with a comment, and a suggestion');
  return { event, activity, thread, suggestion, help, service };
}
const kept = process.env.MADE;
const made = kept && existsSync(kept) ? JSON.parse(readFileSync(kept, 'utf8')) : await make();
if (kept) writeFileSync(kept, JSON.stringify(made));
const { activity } = made;
const [event, thread, suggestion, help, service] = ['event', 'thread', 'suggestion', 'help', 'service'].map((k) => here(made[k]));

// ---- Signed out -------------------------------------------------------------------------------
const prompt = (page) => page.getByRole('dialog', { name: 'Sign in to take part' });
const button = (name) => (page) => page.getByRole('button', { name }).first();
const css = (selector) => (page) => page.locator(selector).first();
const historyCard = (page) => page.locator('.history-shell .history-card.open').first();
const manager = here(commons.manager);
const body = here(commons.northside);

// name, page, then what to press in turn: the last press must open the sheet.
const actions = [
  ['vote Yes in History', `${event}?tab=history`, (p) => historyCard(p).getByRole('button', { name: 'Yes', exact: true })],
  ['vote No in History', `${event}?tab=history`, (p) => historyCard(p).getByRole('button', { name: 'No', exact: true })],
  ['support an event', event, button(/^Support/)],
  ['join an event', event, button('Sign up to join')],
  ['report an event', event, css('.report-trigger')],
  ['write in a chat', `${event}?tab=chat`, (p) => p.locator('.primary-button', { hasText: 'Sign in' })],
  ['support in the feed', BASE, (p) => p.locator('.surface').getByRole('button', { name: /^Support/ }).first()],
  ['vote up a thread', thread, button('Vote up')],
  ['comment on a thread', thread, css('.composer-signin')],
  ['reply to a comment', thread, (p) => p.locator('.comment-card').getByRole('button', { name: /^Reply/ }).first()],
  ['vote on a comment', thread, (p) => p.locator('.comment-card').getByRole('button', { name: 'Vote up' }).first()],
  ['join the platform', `${BASE}/platform`, css('.membership-join')],
  ['join a channel', `${BASE}/channels/testing`, css('.membership-join')],
  ['add feedback', `${BASE}/feedback`, css('.feedback-fab')],
  ['vote on feedback', suggestion, button(/^Vote up|^Support/)],
  ['take a role in a request', help, (p) => p.locator('.role-bar', { hasText: 'Driver' }).getByRole('button', { name: 'Join' })],
  ['support a request', help, button(/^Support/)],
  ['vote Yes on a moderator', `${BASE}/platform`, button('Moderators'), button(/^Yes to /)],
  ['vote No on a moderator', `${BASE}/platform`, button('Moderators'), button(/^No to /)],
  ['join a channel in Discover', `${BASE}/about`, (p) => (p.viewportSize().width > 1000 ? p.locator('body') : button('Open channels and communities')(p)), button('Discover'), (p) => p.locator('.scope-discover .scope-row').getByRole('button', { name: /^Join/ }).first()],
  ['support on the map', `${BASE}/map`, (p) => p.locator('.map-feed-card').getByRole('button', { name: /^Support/ }).first()],
  ['ask a service for something', `${service}?tab=participation`, button('New request')],
  ['borrow', `${manager}?tab=assets`, (p) => p.locator('.thing-row', { hasText: 'Ladder' }).last(), (p) => p.getByRole('dialog', { name: 'Ladder' }).getByRole('button', { name: 'Borrow', exact: true })],
  ['support a holding body, on its page', body, button(/^Support/)],
  ['oppose a holding body, on its page', body, button(/^Oppose/)],
  ['support a holding body, in the list', `${BASE}/assets`, (p) => p.getByRole('tab', { name: 'Holding bodies' }), button(/^Support/)],
];
// A shorter look at some of them: ONLY="vote,borrow".
const only = process.env.ONLY?.split(',');
const wrong = [];
const said = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[role=alert], .held-vote, [class*=held-vote], .toast, .answer.mine')]
      .map((e) => e.textContent.trim())
      .filter(Boolean)
      .join(' | '),
  );
for (const [width, viewport] of Object.entries(sizes)) {
  const guest = await device({ viewport });
  for (const [name, url, ...presses] of actions) {
    if (only && !only.some((o) => name.includes(o))) continue;
    try {
      await guest.goto(url);
      for (const press of presses) {
        const target = press(guest);
        await target.waitFor({ timeout: 30_000 });
        await guest.waitForTimeout(400);
        await target.click({ timeout: 10_000 });
      }
      const before = new URL(guest.url());
      const opened = await prompt(guest).waitFor({ timeout: 6000 }).then(() => true, () => false);
      const words = await said(guest);
      const path = new URL(guest.url()).pathname;
      if (!opened || words || path !== new URL(url).pathname)
        wrong.push(`${width} px, ${name}: ${opened ? 'the sheet' : 'no sheet'}, on ${path}${words ? `, saying "${words}"` : ''}`);
      else {
        assert.equal(await prompt(guest).getByRole('button', { name: 'Log in' }).count(), 1);
        assert.equal(await prompt(guest).getByRole('button', { name: 'Sign up' }).count(), 1);
        await guest.keyboard.press('Escape');
        await prompt(guest).waitFor({ state: 'detached' });
        assert.equal(guest.url(), before.href, 'closing it changes nothing');
      }
    } catch (e) {
      wrong.push(`${width} px, ${name}: could not press it (${String(e).split('\n')[0].slice(0, 120)})`);
    }
  }
  await guest.context().close();
  log(`${width} px: pressed ${actions.length} things`);
}
for (const line of wrong) log(line);
assert.equal(wrong.length, 0, `${wrong.length} actions don't ask people to sign in`);
log('everything that needs an account asks people to sign in, where they are');

// The comments on a suggestion are for people with an account: no likes or replies to press, and
// its own Sign in brings them back to it.
{
  const guest = await device({ viewport: sizes[390] });
  await guest.goto(suggestion);
  await guest.getByText('Sign in to read the comments').waitFor(slow);
  assert.equal(await guest.locator('.feedback-comment').count(), 0);
  await guest.locator('.feedback-comments').getByRole('link', { name: 'Sign in' }).click();
  await guest.waitForURL(/\/onboarding\?/);
  assert.equal(new URL(guest.url()).searchParams.get('next'), new URL(suggestion).pathname);
  await guest.context().close();
  log('comments on a suggestion: nothing to press signed out but Sign in, which comes back to it');
}

// ---- And back ---------------------------------------------------------------------------------
async function logIn(page, words) {
  await page.getByLabel('Recovery phrase').fill(words, slow);
  await agreeIfAsked(page);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
}
async function signUp(page, name) {
  await page.getByLabel('Username').fill(name, slow);
  await page.getByRole('button', { name: 'Next' }).click();
  const words = (await page.locator('ol.grid li').allInnerTexts()).map((t) => t.split(/\s+/).pop());
  await page.getByRole('button', { name: "I've written them down" }).click();
  for (const label of await page.locator('label').allInnerTexts()) {
    const n = Number(label.match(/Word #(\d+)/)?.[1]);
    if (n) await page.getByLabel(`Word #${n}`, { exact: true }).fill(words[n - 1]);
  }
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByLabel('I am 18 or older').check();
  await page.getByLabel('I agree to the community agreement').check();
  await page.getByRole('button', { name: 'Create account' }).click();
}
const inside = (page) => page.locator('.shell[data-signed-in="true"]').waitFor({ timeout: 120_000 });

// Tabs opened by tapping them, so the address says nothing about them. Then a sheet, and the
// Borrow button in it.
async function borrow(viewport, how) {
  const guest = await device({ viewport });
  await guest.goto(manager);
  await guest.getByRole('tab', { name: 'Commons' }).click(slow);
  await guest.locator('.thing-row', { hasText: 'Ladder' }).last().click(slow);
  const thing = guest.getByRole('dialog', { name: 'Ladder' });
  await thing.getByRole('button', { name: 'Borrow', exact: true }).click(slow);
  const [choice, then] = how;
  await prompt(guest).getByRole('button', { name: choice }).click(slow);
  await guest.waitForURL(/\/onboarding\?/);
  await guest.getByRole('tab', { name: choice, selected: true }).waitFor(slow);
  await then(guest);
  await inside(guest);
  await guest.waitForURL((u) => u.href === manager, slow);
  await thing.waitFor(slow);
  assert.equal(await guest.getByRole('tab', { name: 'Commons' }).getAttribute('aria-selected'), 'true');
  assert.equal(await prompt(guest).count(), 0);
  return { guest, thing };
}
const back = await borrow(sizes[390], ['Log in', (p) => logIn(p, people.find((x) => x.name === 'jun_l').phrase)]);
await back.guest.screenshot({ path: `${out}/sign-in-back-390.png` });
await back.thing.getByRole('button', { name: 'Borrow', exact: true }).click(slow);
await back.guest.getByRole('dialog', { name: 'Borrow Ladder' }).waitFor(slow);
await back.guest.context().close();
log('Log in: back on the same tab with the same sheet open, and Borrow works');

const fresh = await borrow(sizes[1920], ['Sign up', (p) => signUp(p, `back${stamp}`)]);
await fresh.guest.screenshot({ path: `${out}/sign-in-back-1920.png` });
await fresh.guest.context().close();
log('Sign up: the same');

// How far down they were, and another tab.
const reader = await device({ viewport: sizes[390] });
await reader.goto(event);
await reader.getByRole('tab', { name: 'History' }).click(slow);
await historyCard(reader).getByRole('button', { name: 'Yes', exact: true }).click(slow);
await prompt(reader).waitFor(slow);
const y = await reader.evaluate(() => window.scrollY);
await prompt(reader).getByRole('button', { name: 'Log in' }).click();
await logIn(reader, people.find((x) => x.name === 'dee_m').phrase);
await inside(reader);
await reader.waitForURL((u) => u.href === event, slow);
await reader.locator('.history-shell').waitFor(slow);
await reader.waitForTimeout(1500);
assert.ok(Math.abs((await reader.evaluate(() => window.scrollY)) - y) < 40, 'as far down as before');
assert.equal(await reader.locator('.answer.mine').count(), 0, 'nothing was voted for them');
await reader.context().close();
log('a vote: back on History, as far down as before, with nothing voted for them');

// A link to a page for members: the sheet, then that page. Its typed address: the sign-up page.
const visitor = await device({ viewport: sizes[390] });
await visitor.goto(`${BASE}/about`);
await visitor.getByRole('button', { name: 'Open channels and communities' }).click(slow);
await visitor.getByRole('button', { name: 'Discover' }).click(slow);
await visitor.locator('.scope-discover').getByRole('searchbox').fill(`nobody${stamp}`);
await visitor.getByRole('link', { name: /Create the channel/ }).click(slow);
await prompt(visitor).waitFor(slow);
assert.equal(new URL(visitor.url()).pathname, '/about', 'still where they were');
await visitor.screenshot({ path: `${out}/sign-in-prompt-390.png` });
await prompt(visitor).getByRole('button', { name: 'Log in' }).click();
await logIn(visitor, people.find((x) => x.name === 'dee_m').phrase);
await visitor.waitForURL(`**/create/channel?name=nobody${stamp}`, { timeout: 120_000 });
log('a link to a page for members asks first, then goes there');

assert.deepEqual(errors, [], 'no page errors');
log('sign-in prompt ok');
await browser.close();
