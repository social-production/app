// One moderator removing child abuse material, end to end (ADR 0184). Everything posted here is
// placeholder text. A new person publishes a post; another reports it as child abuse; founder
// one is told, decides from the report with the post still covered, and removes it alone. It is
// replaced by a note for a guest too, leaves the profile and the index, and the seed stops
// serving it. Anyone reads the removal under Moderators › Activity, without the post's words.
// Both founders put it back, and the post is there again.
//   node tests/e2e/moderator-powers.mjs http://localhost:4174 [screenshot dir]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { BASE, browser, device, errors, log, phraseSignIn, signUp, shots as pair } from './lib.mjs';

const [one, two] = JSON.parse(
  readFileSync(new URL('./fixtures/dev-founders.json', import.meta.url)),
);
const stamp = Date.now().toString(36).slice(-4);
const body = `Test item ${stamp}`;
const out = process.argv[3];
const phone = { viewport: { width: 390, height: 844 } };
// A 1×1 PNG: one plain pixel.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);
const GATEWAY = process.env.SP_GATEWAY ?? 'http://localhost:8080';

/** Light and dark, on a 360 px and a 390 px phone and on a desktop. */
async function shoot(page, name) {
  if (!out) return;
  for (const [size, width, height] of [
    ['360', 360, 740],
    ['390', 390, 844],
    ['desktop', 1280, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await pair(page, `${out}/${name}-${size}`);
  }
  await page.setViewportSize(phone.viewport);
}

/** Load `url` again until `locator` shows. */
async function shows(page, url, locator, what, tries = 40) {
  for (let i = 0; i < tries; i++) {
    await page.goto(url);
    const seen = await locator
      .first()
      .waitFor({ timeout: 10_000 })
      .then(
        () => true,
        () => false,
      );
    if (seen) return;
    await page.waitForTimeout(2000);
  }
  throw new Error(`never saw ${what}`);
}

// Moderators have opened the app before: a report is sealed to the letterbox that makes.
const ann = await device(phone);
await phraseSignIn(ann, one.phrase.split(' '));
const cat = await device(phone);
await phraseSignIn(cat, two.phrase.split(' '));
log('the two founders, so moderators, are signed in');

const poster = await device(phone);
await signUp(poster, `Poster${stamp}`);
await poster.goto(BASE);
await poster.getByRole('button', { name: 'Create', exact: true }).click();
await poster.getByRole('menuitem', { name: /Post/ }).click();
await poster.getByLabel(/What's on your mind/).fill(body);
await poster
  .locator('.create-sheet input[type=file]')
  .setInputFiles({ name: 'test.png', mimeType: 'image/png', buffer: PNG });
await poster.locator('.post-photo-pick img').first().waitFor({ timeout: 30_000 });
await poster.getByRole('button', { name: 'Publish post' }).last().click();
await poster.locator('.linked-body.detail', { hasText: body }).waitFor({ timeout: 120_000 });
const url = poster.url();
await poster.locator('.post-photos img').first().waitFor({ timeout: 60_000 });
const profile = await poster.locator('.discussion-page .header-name').getAttribute('href');
log('a new person published a post');

const reporter = await device(phone);
await signUp(reporter, `Reporter${stamp}`);
await shows(reporter, url, reporter.locator('.linked-body.detail', { hasText: body }), 'the post');
await reporter.getByRole('button', { name: 'Report post' }).click();
await reporter
  .getByRole('dialog', { name: 'Options' })
  .getByRole('menuitem', { name: 'Report post' })
  .click();
const composer = reporter.locator('.report-composer');
await composer.getByRole('radio', { name: /^Child abuse/ }).check();
await composer.getByText('If a child is in danger now, call the police first.').waitFor();
await shoot(reporter, '1-report');
await composer.getByRole('button', { name: 'Send report' }).click();
await composer.getByText('Moderators have been told').waitFor({ timeout: 60_000 });
await shoot(reporter, '1b-sent');
await composer.getByRole('dialog').getByRole('button', { name: 'Close' }).last().click();
log('someone reported it as child abuse, without having to write anything');

// A new person isn't a moderator: the urgent screen has nothing for them.
await reporter.goto(`${BASE}/urgent`);
await reporter.getByText('Nothing urgent').waitFor({ timeout: 60_000 });
log('the reporter, not a moderator, has no urgent reports');

const urgent = ann.getByText(`Post by Poster${stamp}`);
await shows(ann, `${BASE}/urgent`, urgent, 'the urgent report');
await ann.getByText('Reported by 1 person').waitFor();
assert.equal(await ann.getByText(body).count(), 0, 'covered until the moderator uncovers it');
assert.equal(await ann.locator('.urgent-page img').count(), 0, 'no picture either');
await shoot(ann, '2-urgent');
await ann.getByRole('button', { name: 'Uncover the post' }).click();
await ann.getByText(body).waitFor({ timeout: 60_000 });
await ann.locator('.urgent-item img').waitFor({ timeout: 60_000 });
await ann.getByRole('button', { name: 'Cover it again' }).click();
assert.equal(await ann.getByText(body).count(), 0, 'covered again');
await ann.goto(`${BASE}/notifications`);
await ann.getByText('Child abuse reported').first().waitFor({ timeout: 120_000 });
assert.equal(await ann.getByText(body).count(), 0, 'the notification never shows the post');
await ann.getByText('Child abuse reported').first().click();
await urgent.waitFor({ timeout: 60_000 });
await ann.getByRole('button', { name: 'Remove now' }).click();
await ann.getByText('Removed for everyone.').waitFor({ timeout: 60_000 });
await ann.getByText('Nothing urgent').waitFor();
log('founder one was told, decided with the post covered, and removed it alone');

const guest = await device(phone);
await shows(guest, url, guest.getByText('Removed by a moderator'), 'the note, signed out');
assert.equal(await guest.getByText(body).count(), 0);
assert.equal(await guest.locator('.post-photos img').count(), 0);
await shoot(guest, '3-note');
await shows(poster, url, poster.getByText('Removed by a moderator'), "the note for its author");
for (let i = 0; ; i++) {
  const found = await (await fetch(`${GATEWAY}/index/projects?q=${stamp}&posts=true`)).text();
  await guest.goto(`${BASE}${profile}`);
  await guest.waitForTimeout(3000);
  if (!found.includes(body) && !(await guest.getByText(body).count())) break;
  if (i >= 20) throw new Error('the index or the profile still has the post');
}
log('a guest and the author see the note; the profile and the index have dropped the post');

await guest.goto(`${BASE}/platform?board=activity`);
const sheet = guest.getByRole('dialog', { name: 'Moderators' });
await sheet.getByRole('tab', { name: 'Activity' }).waitFor({ timeout: 60_000 });
await sheet.getByText(/removed a post/).first().waitFor({ timeout: 60_000 });
await sheet.getByText(/Reason: child abuse · Today/).first().waitFor();
assert.equal(await sheet.getByText(body).count(), 0, 'the list never shows what was removed');
await shoot(guest, '4-activity');
await sheet.getByRole('button', { name: 'See the decision' }).first().click();
const decision = guest.locator('.takedown-body');
await decision.waitFor();
assert.equal(await guest.getByRole('button', { name: 'Put it back' }).count(), 0);
await shoot(guest, '4b-decision');
log('a guest reads the removal under Activity, and can only read it');

/** A founder's vote to put the newest removal back. */
async function putBack(page) {
  await page.goto(`${BASE}/platform?board=activity`);
  const open = page.getByRole('dialog', { name: 'Moderators' });
  await open.getByRole('button', { name: 'See the decision' }).first().click({ timeout: 120_000 });
  await page.getByRole('button', { name: 'Put it back' }).click();
}
await putBack(ann);
await ann.getByText(/1 of \d moderators want it back/).waitFor({ timeout: 60_000 });
await putBack(cat);
await cat.getByText(/Moderators put it back: \d of \d agreed/).waitFor({ timeout: 60_000 });
await shows(
  reporter,
  url,
  reporter.locator('.linked-body.detail', { hasText: body }),
  'the post again',
);
// The seed gives its records back at its next look (15 s); a page opened before that needs a reload.
await shows(reporter, url, reporter.locator('.post-photos img'), 'its picture again');
await guest.goto(`${BASE}/platform?board=activity`);
await sheet.getByText('Moderators put a post back').first().waitFor({ timeout: 60_000 });
await shoot(guest, '5-put-back');
log('both founders put it back: the post is there again, and that is listed too');

assert.deepEqual(errors, []);
await browser.close();
log('moderator powers: ok');
