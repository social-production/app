// What the demo scripts don't make and the platform map's pictures need: a closed project, a
// private community, an invite waiting for the first founder, feedback, and chats. Local seed only.
//   node scripts/map/more-content.mjs http://localhost:4174
import { BASE, browser, device, log, startGroup, tagTestChannel } from '../../tests/e2e/lib.mjs';
import { daysFromNow, signInFounders } from '../../tests/e2e/event-flow.mjs';
import { privateCommunity } from '../../tests/e2e/demo/economy.mjs';
import { answer, keyOf, message, thread, comment } from '../../tests/e2e/demo/social.mjs';

if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) throw new Error(`only on a local seed, not ${BASE}`);

export const MORE = {
  closed: 'Lantern walk by the creek',
  community: 'elm-street-crew',
  invite: 'Birthday lunch at the hall',
  group: 'Kitchen crew',
  thread: 'What should we cook when it is hot?',
  bug: 'The map forgets my place',
};

const failed = [];
async function part(name, run) {
  try {
    await run();
    log(`✓ ${name}`);
  } catch (e) {
    failed.push(name);
    log(`✗ ${name}: ${String(e?.message ?? e).split('\n')[0]}`);
  }
}
const nameOf = async (page) => {
  await page.goto(`${BASE}/settings`);
  const row = page.getByRole('button', { name: /^Username/ });
  await row.waitFor({ timeout: 60_000 });
  return (await row.innerText()).replace(/^Username/, '').trim();
};
const nextOf = (page) => () => page.getByRole('button', { name: 'Next', exact: true }).click();

const { ann, bob } = await signInFounders({ width: 390, height: 844 });
const [annName, bobName] = [await nameOf(ann), await nameOf(bob)];

await part('chats', async () => {
  await message(ann, await keyOf(bob), 'Can you bring the big pot on Thursday?');
  await answer(bob, annName, 'Yes, and two boxes of tomatoes from the market.');
  await bob.goto(`${BASE}/messages`);
  await startGroup(bob, MORE.group, [annName], 'Shopping at 9, cooking from 10. Who has a car?');
});
await part('a private community', () => privateCommunity(ann, MORE.community, 'Neighbours on Elm Street. Ask someone here for an invite.'));
await part('an invite waiting', async () => {
  const next = nextOf(bob);
  await bob.goto(`${BASE}/create/event`);
  await bob.getByLabel('Event title').fill(MORE.invite);
  await bob.getByLabel('Description').fill('Lunch, then cake. Bring a plate.');
  await next();
  await bob.getByText('Invite only', { exact: true }).click();
  await next();
  await bob.getByLabel('Invite people').fill(annName);
  await bob.getByRole('option', { name: annName, exact: true }).first().click({ timeout: 60_000 });
  await bob.locator('.invite-row').first().waitFor();
  for (let i = 0; i < 3; i++) await next();
  await bob.getByLabel('Plan title').fill('Lunch at the hall');
  await bob.getByLabel('Plan description').fill('Everyone brings a plate.');
  await bob.getByLabel(/^Date/).fill(daysFromNow(8));
  await bob.getByLabel('Start time').fill('12:00');
  await bob.getByLabel('Finish time').fill('15:00');
  await bob.locator('.stage-fields').getByLabel('Title').fill('Lunch');
  await bob.locator('.stage-fields').getByLabel('What happens').fill('Plates on the long table.');
  await next();
  await bob.getByRole('button', { name: 'Publish event' }).click();
  await bob.getByRole('heading', { name: MORE.invite }).waitFor({ timeout: 180_000 });
});
await part('feedback', async () => {
  for (const [title, text] of [
    ['Show how many people are coming', 'On an activity I would like to see the number before I open it.'],
    [MORE.bug, 'I choose a place, close the map, and it starts somewhere else.'],
  ]) {
    await ann.goto(`${BASE}/feedback`);
    await ann.getByRole('button', { name: 'Add feedback' }).click();
    const sheet = ann.getByRole('dialog', { name: 'Add feedback' });
    await sheet.getByRole('radio', { name: title === MORE.bug ? 'Bug' : 'Suggestion' }).click();
    await sheet.getByRole('textbox').nth(0).fill(title);
    await sheet.getByRole('textbox').nth(1).fill(text);
    await sheet.getByRole('button', { name: 'Submit feedback' }).click();
    await sheet.waitFor({ state: 'hidden', timeout: 60_000 });
  }
});
await part('a thread with an answer', async () => {
  const url = await thread(ann, { title: MORE.thread, tag: 'food', text: 'Forty degrees on Thursday. Nobody wants soup.' });
  await comment(bob, url, 'Cold noodles with cucumber. We made them last summer.');
});
await part('a closed project', async () => {
  const next = nextOf(ann);
  await ann.goto(`${BASE}/create/project`);
  await ann.getByLabel(/^Title/).first().fill(MORE.closed);
  await ann.getByLabel('What do you propose?').fill('Make paper lanterns together, then walk the creek path at dusk.');
  await next();
  await tagTestChannel(ann);
  await next();
  await next();
  await ann.getByRole('button', { name: 'Publish proposal' }).click();
  await ann.getByRole('heading', { name: MORE.closed }).waitFor({ timeout: 120_000 });
  await ann.getByRole('button', { name: /^Support/ }).click();
  await ann.waitForTimeout(3000);
  await ann.reload();
  await ann.getByRole('tab', { name: 'Participation' }).click({ timeout: 60_000 });
  await ann.getByRole('button', { name: 'Phase', exact: true }).click({ timeout: 60_000 });
  const sheet = ann.getByRole('dialog', { name: 'Where should this go next?' });
  await sheet.getByRole('radio', { name: /^Close/ }).click();
  await sheet.getByPlaceholder('State why this phase change should happen now.').fill('We walked, and it was lovely. Same time next year.');
  await sheet.getByRole('button', { name: 'Start the vote' }).click();
  await sheet.waitFor({ state: 'hidden', timeout: 60_000 });
});
await part('something made to share out', async () => {
  const kitchen = 'Footscray community kitchen';
  const open = async (page) => {
    await page.goto(`${BASE}/search?q=${encodeURIComponent(kitchen)}`);
    const href = await page.locator('main a', { hasText: kitchen }).first().getAttribute('href', { timeout: 60_000 });
    await page.goto(BASE + href);
    await page.getByRole('tab', { name: 'Participation' }).click({ timeout: 60_000 });
  };
  await open(ann);
  await ann.getByRole('button', { name: 'Add', exact: true }).click({ timeout: 60_000 });
  await ann.getByRole('button', { name: /Produced for distribution/ }).click();
  const batch = ann.getByRole('dialog', { name: 'Produced for distribution' });
  await batch.getByRole('textbox', { name: 'What', exact: true }).fill('Family meals');
  await batch.getByLabel('Amount').fill('60');
  await batch.getByLabel('Unit').fill('meals');
  await batch.getByRole('button', { name: 'Propose' }).click();
  await batch.waitFor({ state: 'hidden', timeout: 60_000 });
  const row = bob.locator('.stock-row', { hasText: 'Family meals' }).first();
  for (let i = 0; i < 10 && !(await row.isVisible()); i++) {
    await open(bob);
    await bob.getByRole('radio', { name: /^Produced/ }).click({ timeout: 20_000 }).catch(() => {});
    await row.waitFor({ timeout: 15_000 }).catch(() => {});
  }
  await row.locator('.stock-chip').click();
  await bob.locator('.choice-bar .choice.yes').click({ timeout: 30_000 });
  await bob.waitForTimeout(8000); // The vote waits five seconds before it is sent (ADR 0190).
});
log(`names: ${annName}, ${bobName}`);
log(failed.length ? `failed: ${failed.join(', ')}` : 'done');
await browser.close();
process.exit(failed.length ? 1 : 0);
