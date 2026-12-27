// One account on several devices (ADR 0175), in browsers: a second one is let in with the three
// words, both are listed under Settings › Devices, and one is taken away with the 24 words.
// An app's part (its own key and pass) is tests/scenarios/tests/device_adding.rs.
//   node tests/e2e/devices.mjs http://localhost:4174 [screens dir]
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

import { BASE, browser, device, errors, keyOf, log, shots, signedIn, signUp } from './lib.mjs';

const out = process.argv[3] ?? 'screens';
mkdirSync(out, { recursive: true });
const phone = { width: 390, height: 844 };

const a = await device();
const words = await signUp(a, `Dee${Date.now().toString(36).slice(-5)}`);
const aKey = await keyOf(a);
const b = await device();
await b.goto(`${BASE}/onboarding`);
await b.getByRole('tab', { name: 'Log in' }).click();
await b.getByRole('link', { name: 'Use a device that is signed in' }).click();
const code = (await b.locator('.link-code-words').innerText()).trim();
await shots(b, `${out}/devices-code`);
log('the new device shows its code');

await a.setViewportSize(phone);
await a.goto(`${BASE}/settings`);
await a.locator('#settings-devices').getByText('This one').waitFor({ timeout: 60_000 });
await a.locator('#settings-devices').getByText('Add a device').click();
await a.getByRole('button', { name: 'Enter a code' }).or(a.getByRole('radio', { name: 'Enter a code' })).or(a.getByRole('tab', { name: 'Enter a code' })).first().click();
await a.getByLabel('The three words on the other device').fill(code);
await a.getByRole('button', { name: 'Next', exact: true }).click();
await a.getByText(/^Add “.+” to your account\?$/).waitFor({ timeout: 30_000 });
await shots(a, `${out}/devices-confirm`);
await a.getByRole('button', { name: 'Add device' }).click();
await a.getByText(/ is signed in\.$/).waitFor({ timeout: 60_000 });
await signedIn(b);
assert.equal(await keyOf(b), aKey, 'both are the same person');
log('the second device is in, with no words typed');

await a.goto(`${BASE}/settings`);
const list = a.locator('#settings-devices');
await list.getByRole('button', { name: /^Remove / }).waitFor({ timeout: 60_000 });
assert.equal(await list.locator('.device-row').count(), 2);
await list.scrollIntoViewIfNeeded();
await shots(a, `${out}/devices-list`);
await list.getByRole('button', { name: /^Remove / }).click();
const sheet = a.getByRole('dialog', { name: /^Remove “/ });
await sheet.getByLabel('Your 24 words').fill(words.join(' '));
await shots(a, `${out}/devices-remove`);
await sheet.getByRole('button', { name: 'Remove device' }).click();
await list.getByText(/ was removed\.$/).waitFor({ timeout: 60_000 });
await list.locator('.device-row').nth(1).waitFor({ state: 'detached', timeout: 30_000 });
await b.reload();
await b.locator('.shell[data-signed-in="false"]').waitFor({ timeout: 60_000 });
await a.reload();
await signedIn(a);
log('a removed device is signed out; the other stays');

assert.deepEqual(errors, [], 'no page errors');
await browser.close();
