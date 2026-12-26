// Photos on threads and comments, and editing and deleting your own (ADR 0151). Founder one
// starts a thread with two photos, comments with three (two tiles, "+1"), edits the comment
// (words and one photo fewer: "· edited"), posts a photo-only comment and deletes it, then
// edits the thread's title and photos ("Edited") and sees the comment with its photos on their
// profile. Last, a post is deleted and leaves for the profile.
//   node tests/e2e/edits.mjs http://localhost:4174 [screenshot dir]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { BASE, browser, device, errors, log, phraseSignIn, tagTestChannel } from './lib.mjs';

const [one] = JSON.parse(readFileSync(new URL('./fixtures/dev-founders.json', import.meta.url)));
const stamp = Date.now().toString(36).slice(-4);
const title = `Mess by the creek ${stamp}`;
const shots = process.argv[3];
// A 1×1 PNG each, named apart; the forms resize photos as chats do.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);
const photos = (n, name) =>
  Array.from({ length: n }, (_, i) => ({ name: `${name}${i}.png`, mimeType: 'image/png', buffer: PNG }));
const shot = async (page, name) => shots && page.screenshot({ path: `${shots}/${name}.png` });

const ann = await device({ viewport: { width: 390, height: 844 } });
await phraseSignIn(ann, one.phrase.split(' '));
await ann.goto(BASE);
await ann.getByRole('button', { name: 'Create', exact: true }).click();
await ann.getByRole('menuitem', { name: /Thread/ }).click();
await ann.getByLabel(/^Thread title/).fill(title);
await ann.getByLabel(/^Opening post/).fill('Someone dumped bags and bottles on the path.');
await ann.locator('.create-sheet input[type=file]').setInputFiles(photos(2, 'mess'));
await ann.locator('.post-photo-pick img').nth(1).waitFor({ timeout: 30_000 });
await ann.getByRole('button', { name: 'Next', exact: true }).click();
await tagTestChannel(ann);
await ann.getByRole('button', { name: 'Publish thread' }).click();
await ann.getByRole('heading', { name: title }).waitFor({ timeout: 120_000 });
await ann.locator('.overview-shell .post-photos[data-count="2"] img').nth(1).waitFor({ timeout: 60_000 });
log('a thread carries its photos');

// A comment with three photos: two tiles, "+1" on the second.
await ann.locator('.composer-field input[type=file]').setInputFiles(photos(3, 'bag'));
await ann.locator('.composer-pick').nth(2).waitFor({ timeout: 30_000 });
const composer = ann.getByLabel('Add a comment');
await composer.fill('Three bags, two bottles.');
await composer.press('Enter');
const mine = ann.locator('.comment-card', { hasText: 'Three bags' });
await mine.locator('.post-photos.compact[data-count="2"]').waitFor({ timeout: 120_000 });
assert.equal((await mine.locator('.post-photo-more').textContent()).trim(), '+1');
assert.equal(await ann.locator('.composer-pick').count(), 0, 'the tray empties on send');
await shot(ann, 'comment-photos');
log('a comment shows two of its three photos, "+1" on the second');

// Edit it: new words, one photo fewer.
await mine.locator('.report-trigger').first().click();
await ann.getByRole('menuitem', { name: 'Edit comment' }).click();
await ann.locator('.reply-bar', { hasText: 'Editing your comment' }).waitFor();
assert.equal(await ann.locator('.composer-pick').count(), 3, 'its photos wait in the tray');
await ann.getByLabel('Edit your comment').fill('Three bags, two bottles, one tyre.');
await ann.locator('.composer-pick button').first().click();
await ann.getByLabel('Edit your comment').press('Enter');
const edited = ann.locator('.comment-card', { hasText: 'one tyre' });
await edited.locator('.comment-edited').waitFor({ timeout: 120_000 });
await edited.locator('.post-photos.compact[data-count="2"]').waitFor({ timeout: 60_000 });
assert.equal(await edited.locator('.post-photo-more').count(), 0, 'two photos left');
assert.equal(await ann.locator('.comment-card').count(), 1, 'an edit is not a second comment');
log('the comment is edited in place and says so');

// A comment can be photos only; its author deletes it.
await ann.locator('.composer-field input[type=file]').setInputFiles(photos(1, 'tyre'));
await ann.locator('.composer-pick').first().waitFor();
await ann.locator('.composer-send').click();
const photoOnly = ann.locator('.comment-card').filter({ has: ann.locator('.post-photos.compact[data-count="1"]') });
await photoOnly.waitFor({ timeout: 120_000 });
await photoOnly.locator('.report-trigger').first().click();
await ann.getByRole('menuitem', { name: 'Delete comment' }).click();
await ann.locator('.confirm-root').getByRole('button', { name: 'Delete', exact: true }).click();
await photoOnly.waitFor({ state: 'detached', timeout: 120_000 });
log('a photo-only comment is posted and deleted');

// Edit the thread: a new title and one photo fewer.
await ann.locator('.overview-shell .report-trigger').first().click();
await ann.getByRole('menuitem', { name: 'Edit thread' }).click();
await ann.locator('.post-photo-pick img').nth(1).waitFor({ timeout: 60_000 });
await ann.getByLabel(/^Thread title/).fill(`${title} (cleaned up)`);
await ann.locator('.post-photo-pick button').first().click();
await ann.getByRole('button', { name: 'Save changes' }).click();
await ann.getByRole('heading', { name: `${title} (cleaned up)` }).waitFor({ timeout: 120_000 });
await ann.locator('.overview-shell .space-edited').waitFor();
await ann.locator('.overview-shell .post-photos[data-count="1"]').waitFor({ timeout: 60_000 });
await shot(ann, 'thread-edited');
log('the thread is edited: title, photos and "Edited"');

// The comment, with its photos, on the author's profile.
const thread = ann.url();
await ann.locator('.overview-shell .detail-by a').first().click();
await ann.waitForURL(/\/profile\//);
const profile = ann.url();
const row = ann.locator('.comment-activity-card', { hasText: title }).filter({ hasText: 'one tyre' });
const listed = () => row.waitFor({ timeout: 20_000 }).then(() => true, () => false);
for (let i = 0; !(await listed()); i++) {
  if (i >= 10) {
    await shot(ann, 'profile-missing');
    const rows = await ann.locator('.comment-activity-card').allTextContents();
    throw new Error(`the edited comment never reached the profile: ${rows.join(' | ')}`);
  }
  await ann.reload();
}
await row.locator('.post-photos.compact[data-count="2"]').waitFor({ timeout: 60_000 });
assert.equal(await row.locator('.comment-open-chat').count(), 0);
log('the profile lists the comment with its photos');

// A post, deleted: it says so and the page leaves for the profile.
await ann.goto(BASE);
await ann.getByRole('button', { name: 'Create', exact: true }).click();
await ann.getByRole('menuitem', { name: /Post/ }).click();
await ann.getByLabel(/What's on your mind/).fill(`Short-lived ${stamp}`);
await ann.getByRole('button', { name: 'Publish post' }).last().click();
await ann.locator('.linked-body.detail', { hasText: `Short-lived ${stamp}` }).waitFor({ timeout: 120_000 });
await ann.locator('.post-head-detail .report-trigger').first().click();
await ann.getByRole('menuitem', { name: 'Delete post' }).click();
await ann.locator('.confirm-root').getByRole('button', { name: 'Delete', exact: true }).click();
await ann.waitForURL(profile, { timeout: 120_000 });
log(`deleted a post; thread ${thread}`);

assert.deepEqual(errors, []);
await browser.close();
log('edits: ok');
