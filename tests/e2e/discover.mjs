// web's Discover sheet (left rail, ADR 0068 part b): a signed-out phone opens the rail, taps
// Discover, sees the test channel, filters to Communities and back, searches, and opens it.
//   node tests/e2e/discover.mjs http://localhost:4174 [screens dir]
// It creates the shared test channel if it is missing (one founder sign-in), so it may run live.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

import { BASE, browser, device, errors, log, signUp, feedScope, TEST_CHANNEL, ensureTestChannel } from './lib.mjs';

const out = process.argv[3] ?? 'screens';
mkdirSync(out, { recursive: true });

await ensureTestChannel();
const guest = await device({ viewport: { width: 390, height: 844 } });
await guest.goto(BASE);
const sheet = guest.locator('.scope-discover');
const row = sheet.locator('.scope-row', { hasText: TEST_CHANNEL });
// A new channel takes a minute or two to reach the node's index: reopen until it lists it.
for (let i = 0; ; i++) {
  await guest.getByRole('button', { name: 'Open channels and communities' }).click();
  await guest.getByRole('button', { name: 'Discover' }).click();
  await sheet.getByRole('heading', { name: 'Discover' }).waitFor();
  if (await row.first().waitFor({ timeout: 10_000 }).then(() => true, () => false)) break;
  if (i >= 20) throw new Error(`${TEST_CHANNEL} never appeared in Discover`);
  await guest.reload();
}
assert.match(await row.first().locator('.scope-meta').innerText(), /^Channel · \d+ members?$/);
await guest.screenshot({ path: `${out}/phone390-discover.png` });
log('Discover lists the test channel');

const filter = sheet.getByRole('radiogroup', { name: 'Filter channels and communities' });
await filter.getByRole('radio', { name: 'Communities' }).click();
await row.first().waitFor({ state: 'detached' });
await filter.getByRole('radio', { name: 'Channels' }).click();
await sheet.getByPlaceholder('Find channels and communities').fill(TEST_CHANNEL);
await sheet.getByPlaceholder('Find channels and communities').fill(`${TEST_CHANNEL}-nothing-here`);
await sheet.getByText('No matches.').waitFor({ timeout: 10_000 });
await sheet.getByPlaceholder('Find channels and communities').fill(TEST_CHANNEL);
await row.first().locator('.scope-row-link').click();
await guest.waitForURL(`**/channels/${TEST_CHANNEL}`);
await guest.getByRole('heading', { name: TEST_CHANNEL }).waitFor({ timeout: 60_000 });
assert.equal(await sheet.count(), 0, 'the sheet closed');
assert.equal(await guest.locator('.left-rail[data-open="true"]').count(), 0, 'the rail closed');
log('Discover filters, searches and opens the channel');

// A name nobody has yet: Discover offers both kinds, and the form opens with it.
const ann = await device({ viewport: { width: 390, height: 844 } });
await signUp(ann, `disco${Date.now().toString(36).slice(-5)}`);
await ann.goto(BASE);
await ann.getByRole('button', { name: 'Open channels and communities' }).click();
await ann.getByRole('button', { name: 'Discover' }).click();
const annSheet = ann.getByRole('dialog', { name: 'Discover' });
await annSheet.getByPlaceholder('Find channels and communities').fill('seed-swap');
await annSheet.getByRole('link', { name: 'Create the channel “seed-swap”' }).waitFor();
await annSheet.getByRole('link', { name: 'Create the community “seed-swap”' }).click();
await ann.waitForURL('**/create/community?name=seed-swap');
assert.equal(await ann.getByLabel(/^Community handle/).inputValue(), 'seed-swap');
log('Discover starts a channel or a community with the name typed');

// A new account's Home is empty: Find channels opens Discover there, and joining fills Home.
await ann.goto(BASE);
await feedScope(ann, 'Home');
await ann.getByText('Your Home is quiet').waitFor({ timeout: 60_000 });
await ann.screenshot({ path: `${out}/phone390-home-quiet.png` });
await ann.getByRole('button', { name: 'Find channels' }).click();
await annSheet.locator('.scope-row', { hasText: TEST_CHANNEL }).first().getByRole('button', { name: /^Join/ }).click({ timeout: 60_000 });
await annSheet.locator('.scope-row', { hasText: TEST_CHANNEL }).first().getByText('Joined').waitFor({ timeout: 60_000 });
assert.equal(new URL(ann.url()).pathname, '/', 'still on Home');
log('Find channels on an empty Home opens Discover, and you join there');

assert.deepEqual(errors, []);
await browser.close();
log('discover: ok');
