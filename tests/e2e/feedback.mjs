// Feedback for someone signed out (platform map, PR #631): Ann, signed in, writes a suggestion and
// a comment; a guest opens it, reads the suggestion, and is offered Sign in for the comments, which
// comes back to it.
//   node tests/e2e/feedback.mjs http://localhost:4174 [screens dir]
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

import { BASE, browser, device, errors, log, signUp } from './lib.mjs';

const out = process.argv[3] ?? 'screens';
mkdirSync(out, { recursive: true });
const phone = { width: 390, height: 844 };
const stamp = Date.now().toString(36).slice(-5);
const title = `A bigger map ${stamp}`;

const ann = await device({ viewport: phone });
await signUp(ann, `ann${stamp}`);
await ann.goto(`${BASE}/feedback`);
await ann.locator('.feedback-fab').click();
const sheet = ann.getByRole('dialog');
await sheet.getByRole('textbox').first().fill(title);
await sheet.getByRole('textbox').last().fill('It would help on a computer.');
await sheet.locator('.sheet-submit').click();
await ann.getByText(title).first().click({ timeout: 60_000 });
await ann.waitForURL(/\/feedback\/.+/);
const url = ann.url();
const field = ann.getByRole('textbox', { name: 'Add a comment' });
await field.fill('Yes please');
await field.press('Enter');
await ann.locator('.feedback-comment', { hasText: 'Yes please' }).waitFor({ timeout: 60_000 });
log('ann wrote a suggestion and a comment');

const guest = await device({ viewport: phone });
const heading = guest.getByRole('heading', { name: title });
for (let i = 0; ; i++) {
  await guest.goto(url);
  if (await heading.waitFor({ timeout: 10_000 }).then(() => true, () => false)) break;
  if (i >= 12) throw new Error('the guest never saw the suggestion');
}
await guest.getByText('Sign in to read the comments').waitFor();
await guest.screenshot({ path: `${out}/phone390-feedback-guest.png` });
await guest.getByRole('link', { name: 'Sign in', exact: true }).click();
await guest.waitForURL(/\/onboarding\?next=/);
assert.equal(new URL(guest.url()).searchParams.get('next'), new URL(url).pathname);
log('a guest reads it, and Sign in comes back to it');

assert.deepEqual(errors, []);
await browser.close();
log('feedback ok');
