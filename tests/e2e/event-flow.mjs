// Shared steps for browser tests that need an event moved through its phases by the two dev
// founders (scripts/dev-seed.sh): create it, Advance to … with a vote, file and approve an
// event plan. Used by events.mjs and activities.mjs.
import { readFileSync } from 'node:fs';

import { BASE, addPlan, continueSteps, device, log, phraseSignIn, reviewPlan } from './lib.mjs';
import { addArt } from './demo/art.mjs';

export const founders = () =>
  JSON.parse(readFileSync(process.env.SP_FOUNDERS ?? new URL('./fixtures/dev-founders.json', import.meta.url)));

/** Both founders signed in on their own devices (`viewport` for founder one's). */
export async function signInFounders(viewport) {
  const [one, two] = founders();
  const ann = await device(viewport ? { viewport } : {});
  await retrySignIn(ann, one.phrase.split(' '));
  const bob = await device();
  await retrySignIn(bob, two.phrase.split(' '));
  return { ann, bob };
}

/** The first log-in on a fresh local seed can outlast the wait while its cells warm up; the
 * next one is quick, so try once more. */
async function retrySignIn(page, words) {
  try {
    await phraseSignIn(page, words);
  } catch {
    log('first log-in timed out on a cold seed; trying again');
    await phraseSignIn(page, words);
  }
}

/** Founder one proposes what becomes a public event once an event plan leads it out of its
 * Plan phase (ADR 0059: public events start as typeless proposals) and supports it; founder
 * two joins and supports it. Returns its URL. */
export async function createEvent(ann, bob, title, art, about = 'Weed, mulch and share lunch.', tag = null) {
  const earlier = JSON.parse(process.env.DEMO_RESUME ?? '{}')[title];
  if (earlier) return earlier;
  await ann.goto(`${BASE}/create/project`);
  if (art) await addArt(ann, ...art);
  await ann.getByLabel(/^Title/).first().fill(title);
  await ann.getByLabel('What do you propose?').fill(about);
  await continueSteps(ann, 3, tag);
  await ann.getByRole('button', { name: 'Publish proposal' }).click();
  await ann.getByRole('heading', { name: title }).waitFor({ timeout: 120_000 });
  const eventUrl = ann.url().split('?')[0];
  await ann.getByRole('button', { name: /^Support/ }).click();
  await bob.goto(eventUrl);
  await bob.getByRole('heading', { name: title }).waitFor({ timeout: 120_000 });
  await bob.getByRole('button', { name: /^Join / }).click();
  await bob.getByRole('button', { name: '2 members' }).waitFor({ timeout: 60_000 });
  await bob.getByRole('button', { name: /^Support/ }).click();
  await until(ann, () => ann.getByRole('button', { name: '2 members' }), 'the second member');
  return eventUrl;
}

/** Reload until the loaded event page shows `locator` (gossip between the two agents). Each page gets
 * some time: it may be what writes a vote's result, and a reload cuts that off. */
export async function until(page, locator, what) {
  for (let i = 0; i < 20; i++) {
    await page.locator('.project-detail h1').waitFor({ state: 'attached', timeout: 60_000 });
    const there = locator().first().waitFor({ state: 'attached', timeout: 10_000 });
    if (await there.then(() => true, () => false)) return;
    await page.reload();
  }
  throw new Error(`timed out waiting for ${what}`);
}

/** Vote Yes on the open phase move in the Take part tab's dock. */
export async function voteYes(page) {
  const vote = () => page.getByRole('button', { name: /^Vote: / });
  await page.keyboard.press('Escape');
  for (let i = 0; ; i++) {
    await page.locator('.project-detail h1').waitFor({ state: 'attached', timeout: 60_000 });
    await page.getByRole('tab', { name: /^(Take part|Participation)$/ }).click();
    if (await vote().count()) break;
    if (i >= 40) throw new Error('timed out waiting for an open proposal');
    await page.waitForTimeout(3000);
    await page.reload();
  }
  await vote().click();
  await page.locator('.choice-bar .choice.yes').click();
}

/** web's Phase ▾ menu: "Advance to …" with a reason. */
export async function advance(page) {
  // A phase vote an earlier run opened is still open, so Phase can't start another (DEMO_RESUME).
  if (process.env.DEMO_RESUME) return advanceOnce(page).catch(() => {});
  return advanceOnce(page);
}

async function advanceOnce(page) {
  await page.reload();
  await page.getByRole('tab', { name: /^(Take part|Participation)$/ }).click();
  await page.getByRole('button', { name: 'Phase', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Where should this go next?' });
  await sheet.getByRole('radio', { name: /^Advance to / }).click();
  await sheet.getByPlaceholder('State why this phase change should happen now.').fill('We are ready.');
  await sheet.getByRole('button', { name: 'Start the vote' }).click();
  try {
    await sheet.waitFor({ state: 'hidden', timeout: 60_000 });
  } catch (e) {
    log('advance sheet:', await sheet.innerText());
    throw e;
  }
}

/** Founder one advances, founder two votes yes; waits for the event to show `stage`. */
export async function advanceTo(ann, bob, stage) {
  if (process.env.DEMO_RESUME) {
    await bob.reload();
    const current = bob.locator('.phase-bar .segment.current .label', { hasText: stage });
    if (await current.waitFor({ timeout: 30_000 }).then(() => true, () => false)) return;
  }
  await advance(ann);
  await voteYes(bob);
  await until(bob, () => bob.locator('.phase-bar .segment.current .label', { hasText: stage }), stage);
}

const isoDay = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const daysFromNow = (n) => isoDay(new Date(Date.now() + n * 24 * 60 * 60 * 1000));

/** web's event plan wizard: overview, schedule (a single `date`, or `range: [from, to]`),
 * times, place, support, one stage, review; submits it. */
export async function filePlan(page, { title, date, range, start, finish, place }) {
  await page.reload();
  await page.getByRole('tab', { name: /^(Take part|Participation)$/ }).click();
  await addPlan(page, 'Event plan');
  const wizard = page.getByRole('dialog', { name: /^Event plan$/i });
  const next = () => wizard.getByRole('button', { name: 'Next', exact: true }).click();
  await wizard.getByLabel(/^Title/).first().fill(title);
  await wizard.getByLabel(/^Description/).first().fill('Tools out at nine, lunch at noon.');
  await next(); // → schedule mode
  if (range) await wizard.getByRole('radio', { name: /Date range/ }).click();
  await next(); // → date(s)
  if (range) {
    await wizard.getByLabel('Start date').fill(range[0]);
    await wizard.getByLabel('End date').fill(range[1]);
  } else {
    await wizard.getByLabel('Date').fill(date);
  }
  await next(); // → times
  await wizard.getByLabel('Start time').fill(start);
  await wizard.getByLabel('Finish time').fill(finish);
  await next(); // → place
  await wizard.getByRole('textbox', { name: 'Place' }).fill(place);
  await next();
  await wizard.getByLabel('Support it answers').fill('Everyone who signalled can come.');
  await next();
  await wizard.getByPlaceholder('Harvest Friday').fill('Morning');
  await wizard.getByPlaceholder('What happens in this stage?').fill('Weed the beds.');
  await next(); // → review
  await wizard.getByText(`${start} – ${finish}`).waitFor();
  await wizard.getByRole('button', { name: 'Propose plan' }).click();
  await page.locator('.plan-card', { hasText: title }).waitFor({ timeout: 60_000 });
}

/** Rate every criterion "Support" and vote Yes; waits for `yes` votes on the card. */
export async function assess(page, planTitle, yes) {
  await page.getByRole('tab', { name: /^(Take part|Participation)$/ }).click();
  await page.locator('.plan-card', { hasText: planTitle }).click();
  await reviewPlan(page);
  await page.locator('.plan-card', { hasText: `${yes} yes` }).waitFor({ timeout: 120_000 });
  await page.keyboard.press('Escape');
}

/** Both founders approve the plan until it leads. */
export async function approvePlan(ann, bob, planTitle) {
  await assess(ann, planTitle, 1);
  await until(bob, () => bob.locator('.plan-card', { hasText: planTitle }), 'the plan');
  await assess(bob, planTitle, 2);
  await until(bob, () => bob.locator('.plan-card.leading', { hasText: planTitle }), 'the plan to lead');
}
