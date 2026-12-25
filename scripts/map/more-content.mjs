// What the demo scripts don't make and the platform map's pictures need: a private
// community, an invite waiting for the first founder, feedback, a request, a post and chats. Local seed only.
//   node scripts/map/more-content.mjs http://localhost:4174
// PARTS=feedback,chats makes only the parts whose names start so (a run that failed half-way).
import { BASE, TAG_SEARCH, browser, log, pickScopeTag } from '../../tests/e2e/lib.mjs';
import { daysFromNow, signInFounders } from '../../tests/e2e/event-flow.mjs';
import { privateCommunity } from '../../tests/e2e/demo/economy.mjs';
import { projectChat } from '../../tests/e2e/demo/steps.mjs';
import { answer, comment, gardenPhoto, helpRequest, keyOf, message, post, thread } from '../../tests/e2e/demo/social.mjs';

if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) throw new Error(`only on a local seed, not ${BASE}`);

export const MORE = {
  community: 'elm-street-crew',
  invite: 'Birthday lunch at the hall',
  group: 'Kitchen crew',
  request: 'Help moving a couch',
  proposal: 'Night walk along the creek',
  thread: 'What should we cook when it is hot?',
  bug: 'The map forgets my place',
};

const failed = [];
const parts = process.env.PARTS?.split(',');
async function part(name, run) {
  if (parts && !parts.some((p) => name.startsWith(p))) return;
  try {
    await run();
    log(`✓ ${name}`);
  } catch (e) {
    failed.push(name);
    log(`✗ ${name}: ${String(e?.message ?? e).split('\n').slice(0, 3).join(' ')}`);
    if (process.env.DEBUG_SHOTS) await ann.screenshot({ path: `${process.env.DEBUG_SHOTS}/more-${name.replace(/\W+/g, '-')}.png` });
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
});
await part('a group', async () => {
  await bob.goto(`${BASE}/messages`);
  await bob.getByRole('button', { name: 'New message' }).click();
  await bob.getByRole('button', { name: 'New group' }).click();
  await bob.locator('.person-row').filter({ has: bob.getByText(annName, { exact: true }) }).first().click({ timeout: 60_000 });
  await bob.getByRole('button', { name: 'Next' }).click();
  await bob.getByLabel('Group name').fill(MORE.group);
  await bob.getByRole('button', { name: 'Create group' }).click();
  await bob.waitForURL(/\/messages\?conversation=/, { timeout: 300_000 });
  const box = bob.getByRole('textbox', { name: 'Write a message...' });
  await box.fill('Shopping at 9, cooking from 10. Who has a car?', { timeout: 120_000 });
  await box.press('Enter');
  await bob.waitForTimeout(4000);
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
  await bob.getByRole('option').filter({ has: bob.getByText(annName, { exact: true }) }).first().click({ timeout: 60_000 });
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
await part('a request for help', () => helpRequest(bob, {
  title: MORE.request, text: 'A three-seater, down one flight of stairs. Pizza after!', place: 'Hope Lane, Brunswick', tag: 'food',
  roles: [['Lifting', 'Two or three pairs of hands for an hour.'], ['A van', 'Anyone with room for a couch.']],
}));
await part('a post with a photo', async () => {
  await post(ann, { text: 'The beds are in. Twelve of them, soil and all. Watering starts on Monday.', photo: await gardenPhoto(ann) });
  const url = ann.url().split('?')[0];
  await bob.goto(url);
  const box = bob.getByRole('textbox', { name: 'Add a comment' });
  await box.fill('I can water on Tuesdays.', { timeout: 60_000 });
  await box.press('Enter');
  await bob.locator('.comment-card').first().waitFor({ timeout: 60_000 });
});
await part('a proposal with a value', async () => {
  await ann.goto(`${BASE}/create/project`);
  await ann.getByLabel(/^Title/).first().fill(MORE.proposal);
  await ann.getByLabel('What do you propose?').fill('Make paper lanterns together, then walk the creek path at dusk.');
  await ann.getByRole('button', { name: 'Next', exact: true }).click();
  await pickScopeTag(ann, TAG_SEARCH, 'food');
  for (let i = 0; i < 2; i++) await ann.getByRole('button', { name: 'Next', exact: true }).click();
  await ann.getByRole('button', { name: 'Publish proposal' }).click();
  await ann.getByRole('heading', { name: MORE.proposal }).waitFor({ timeout: 120_000 });
  await ann.getByRole('button', { name: /^Support/ }).click();
  await ann.getByRole('tab', { name: 'Participation' }).click();
  for (const [value, score] of [['Everyone can walk it', 9], ['Made from what we have', 7]]) {
    await ann.getByRole('button', { name: 'Add value' }).click({ timeout: 60_000 });
    const sheet = ann.getByRole('dialog', { name: 'Add value' });
    await sheet.getByPlaceholder(/^Add a value/).fill(value);
    await sheet.locator('.dots button').nth(score - 1).click();
    await sheet.getByRole('button', { name: 'Add value' }).click();
    await sheet.waitFor({ state: 'hidden', timeout: 90_000 });
  }
});
await part('words in the project’s chat', async () => {
  await ann.goto(`${BASE}/search?q=Footscray`);
  const href = await ann.locator('main a', { hasText: 'Footscray community kitchen' }).first().getAttribute('href', { timeout: 60_000 });
  await projectChat(ann, BASE + href, 'Knives and boards are in the blue box by the door.');
  await projectChat(bob, BASE + href, 'I can do the market run if someone lends me a trolley.');
});
log(`names: ${annName}, ${bobName}`);
log(failed.length ? `failed: ${failed.join(', ')}` : 'done');
await browser.close();
process.exit(failed.length ? 1 : 0);
