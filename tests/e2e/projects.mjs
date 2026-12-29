// M2 projects end to end against a local seed node (run it as described in accounts.mjs):
// create a channel and a project tagged with it through the "+" menu, find it in the feed
// (archivist + index) and on the channel's page (ADR 0068), join, support, search by tag,
// web's tag chips and their "+N" sheet, web's Share + (prj-share, Create post), and the New-member limit of 2 listings a week (a
// channel counts until the next directory reset, ADR 0068).
//   node tests/e2e/projects.mjs http://localhost:4174
import assert from 'node:assert/strict';

import { BASE, browser, device, errors, log, pickScopeTag, signUp, tagTestChannel } from './lib.mjs';

const stamp = Date.now().toString(36).slice(-4);
const title = `Seed library ${stamp}`;
const channel = `seeds${stamp}`;

async function createChannel(page, handle) {
  await page.goto(BASE);
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await page.getByRole('menuitem', { name: /Channel/ }).click();
  await page.getByLabel(/Channel handle/).fill(handle);
  await page.getByLabel(/Description/).fill('Seed saving and swaps.');
  await page.getByRole('button', { name: 'Create channel' }).click();
  await page.getByRole('heading', { name: handle }).waitFor({ timeout: 120_000 });
}

// Starts from the page you are on: right after making the channel, it is offered from this
// device's memory before the index lists it (a reload would wait on the index, ~1–3 min live).
async function createProject(page, name, tag) {
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await page.getByRole('menuitem', { name: /Proposal/ }).click();
  await page.getByLabel('Title').fill(name);
  await page.getByLabel('What do you propose?').fill('Share seeds between gardens.\n\nMore detail later.');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  // The scope step: the project's own channel first (its main tag), then the shared test
  // channel as a second one (so the card shows web's "+1" on phones).
  await pickScopeTag(page, 'Search channels and communities', tag);
  await tagTestChannel(page);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  // Then the place (c8a6735 moved it after the channels).
  await page.getByRole('radio', { name: /Online/ }).check();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: 'Publish proposal' }).click();
}

/** Reload the feed until `text` shows (the archivist indexes every 15 s, plus gossip). */
async function waitInFeed(page, text, path = '/') {
  const t0 = Date.now();
  for (;;) {
    await page.goto(`${BASE}${path}`);
    await page.locator('.feed-page').waitFor();
    await page.locator('.empty-block, .project-card').first().waitFor({ timeout: 60_000 });
    // Count only once the feed has loaded (its skeleton rows are gone).
    await page.locator('.feed-page .skeleton-list').waitFor({ state: 'detached', timeout: 60_000 });
    if (await page.locator('.project-card', { hasText: text }).count()) return (Date.now() - t0) / 1000;
    if (Date.now() - t0 > 180_000) throw new Error(`${text} not in the feed after 3 min`);
    await page.waitForTimeout(3000);
  }
}

const ann = await device();
await signUp(ann, `ann_${stamp}`);
await createChannel(ann, channel);
log('created a channel');
await createProject(ann, title, channel);
await ann.getByRole('heading', { name: title }).waitFor({ timeout: 120_000 });
await ann.getByRole('button', { name: 'More actions' }).waitFor(); // joined: the ⋯ dock
assert.equal((await ann.getByRole('button', { name: '1 member', exact: true }).count()), 1, 'creator is the first member');
log('created; the creator is a member');
const projectUrl = ann.url();

const bob = await device();
await signUp(bob, `bob_${stamp}`);
log(`project in Bob's feed after ${(await waitInFeed(bob, title)).toFixed(0)}s`);
await bob.locator('.project-card', { hasText: title }).locator('a.title').click();
await bob.getByRole('heading', { name: title }).waitFor({ timeout: 120_000 });
await bob.getByRole('button', { name: 'Join project' }).click();
await bob.getByRole('button', { name: '2 members' }).waitFor({ timeout: 60_000 });
await bob.getByRole('button', { name: /^Support/ }).click();
await bob.getByText('100%').first().waitFor();
log('Bob joined and supported');

// A guest (signed out) browses the feed, as on web; supporting asks them to sign in.
const guest = await device();
await waitInFeed(guest, title);
const guestCard = guest.locator('.project-card', { hasText: title });
// Feed rows name no author (ADR 0097): the type label leads the row instead.
await guestCard.locator('.feed-lead-meta .surface-type-label').waitFor();
await guestCard.getByRole('button', { name: /^Support/ }).click();
await guest.getByRole('dialog', { name: 'Sign in to take part' }).waitFor();
log('a guest sees the feed with names, and Support asks them to sign in');

await ann.reload();
for (let i = 0; i < 20 && !(await ann.getByRole('button', { name: '2 members' }).count()); i++) {
  await ann.waitForTimeout(3000);
  await ann.reload();
}
await ann.getByRole('button', { name: '2 members' }).click();
const people = ann.getByRole('dialog', { name: 'People' });
await people.locator('.member-row', { hasText: `bob_${stamp}` }).waitFor();
await people.getByRole('button', { name: 'Back' }).click();
log('Ann sees Bob on the People page');

// The share sheet (Owner Notes Mockups §6) on the project page: send to Bob (a direct-chat
// message plus web's `prj-share` notification), and "Quote in a post" quotes it.
await ann.getByRole('button', { name: 'Share project' }).click();
await ann.getByRole('button', { name: 'Copy link' }).waitFor();
const shareSearch = ann.getByLabel('Search people');
for (let i = 0; ; i++) {
  await shareSearch.fill('');
  await shareSearch.fill(`bob_${stamp}`);
  const row = ann.locator('.share-face', { hasText: `bob_${stamp}` }).first();
  if (await row.waitFor({ timeout: 5_000 }).then(() => true, () => false)) {
    await row.click();
    break;
  }
  if (i >= 30) throw new Error('Bob never appeared in the share search');
}
await ann.getByRole('button', { name: 'Send', exact: true }).click();
await shareSearch.waitFor({ state: 'detached', timeout: 120_000 });
await ann.getByRole('button', { name: 'Share project' }).click();
await ann.getByRole('button', { name: 'Quote in a post' }).click();
await ann.waitForURL(/\/create\/post/);
await ann.locator('.quoted-card', { hasText: title }).waitFor({ timeout: 60_000 });
log('Ann shared the project with Bob, and Quote in a post quotes it');

const shared = bob.locator('.notification-card', { hasText: `${title} was shared with you.` });
for (let i = 0; ; i++) {
  await bob.goto(`${BASE}/notifications`);
  await bob.getByRole('heading', { name: 'Notifications' }).waitFor({ timeout: 60_000 });
  if (await shared.first().waitFor({ timeout: 9_000 }).then(() => true, () => false)) break;
  if (i >= 40) throw new Error('the share never reached Bob');
}
await shared.first().getByText(/^Project · /).waitFor();
await shared.first().click();
await bob.getByRole('heading', { name: title }).waitFor({ timeout: 120_000 });
assert.equal(new URL(bob.url()).pathname, new URL(projectUrl).pathname);
log('Bob opened it from the notification');

// Edits are proposals since M3: tests/e2e/governance.mjs covers them.
// web's Search page: a tag finds the project as a result row.
for (let i = 0; ; i++) {
  await bob.goto(`${BASE}/search?q=seeds`);
  await bob.getByRole('heading', { name: 'Search', exact: true }).waitFor();
  const row = bob.locator('.result-card', { hasText: title });
  try {
    await row.waitFor({ timeout: 10_000 });
    break;
  } catch (e) {
    if (i >= 12) throw e;
  }
}
log('search by tag finds the project');

// The channel's page lists what is tagged with it.
for (let i = 0; ; i++) {
  await bob.goto(`${BASE}/channels/${channel}`);
  await bob.getByRole('heading', { name: channel }).waitFor({ timeout: 60_000 });
  const card = bob.locator('.project-card', { hasText: title });
  await bob.locator('.feed-page .skeleton-list').waitFor({ state: 'detached', timeout: 60_000 });
  // The list may not have started loading yet, so give the card a moment.
  if (await card.first().waitFor({ timeout: 15_000 }).then(() => true, () => false)) break;
  if (i >= 20) throw new Error('the project never showed on its channel page');
  await bob.waitForTimeout(3000);
}
log('the channel page lists the project');

// web's tag chips: each tag has its scope icon and opens its page; on a phone the card shows
// one tag and "+1" opens web's ScopeSheet with both.
await guest.setViewportSize({ width: 390, height: 844 });
await guest.goto(`${BASE}/channels/${channel}`);
const tagged = guest.locator('.project-card', { hasText: title });
await tagged.waitFor({ timeout: 60_000 });
const firstTag = tagged.locator('a.tag-plain');
assert.equal(await firstTag.count(), 1, 'one tag shows on a phone');
assert.equal(await firstTag.getAttribute('href'), `/channels/${channel}`);
assert.equal(await firstTag.locator('svg').count(), 1, 'the tag has its channel icon');
await tagged.getByRole('button', { name: 'Show 1 more tag' }).click();
const sheet = guest.locator('.scope-sheet');
await sheet.locator('.scope-row', { hasText: 'testing' }).waitFor();
assert.equal(await sheet.locator('.scope-row').count(), 2, 'the sheet lists both tags');
await sheet.locator('.scope-row', { hasText: 'testing' }).click();
await guest.waitForURL(/\/channels\/testing/);
log('tags show their icons and open their channel; "+1" lists them all');

await ann.goto(`${BASE}/create/project`);
await ann.getByText('No type yet').waitFor({ timeout: 60_000 });
assert.equal(await ann.getByText('New members can start').count(), 0, 'the limit shows near its end');
log('a New member with most of the week left sees no limit note');

// A page you have seen before opens on its copy, reads the project once more and rests. It used to
// read it over and over, which also kept the bell and the activity panel waiting for ever.
await ann.goto(projectUrl);
await ann.getByRole('heading', { name: title }).waitFor({ timeout: 60_000 });
let reads = 0;
ann.on('console', (m) => (reads += /^\[sp-trace\] \S*get_project /.test(m.text())));
await ann.evaluate(() => localStorage.setItem('sp-trace', '1'));
await ann.reload();
await ann.getByRole('heading', { name: title }).waitFor({ timeout: 60_000 });
await ann.waitForTimeout(10_000);
assert.ok(reads > 0, 'the page is read again behind its copy');
reads = 0;
await ann.waitForTimeout(5000);
assert.equal(reads, 0, 'an open project page is not read again and again');
await ann.evaluate(() => localStorage.removeItem('sp-trace'));
log('a project page seen before rests once it is read');

assert.deepEqual(errors, [], 'no page errors');
log('all M2 project checks passed');
await browser.close();
