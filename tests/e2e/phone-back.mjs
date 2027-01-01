// Android's Back with the map open over a page: back to that page, not to the one before it (a real
// phone, 1 Jan 2027). `BackButton.kt` asks the page with `spBack()`; `SpBack` stands in for the app.
//   node tests/e2e/phone-back.mjs http://localhost:4174
import assert from 'node:assert/strict';

import { BASE, browser, device, errors, log } from './lib.mjs';

const page = await device({ viewport: { width: 390, height: 844 } });
await page.addInitScript(() => (window.SpBack = { ready: () => undefined }));
await page.goto(BASE);
await page.goto(`${BASE}/about`);
const map = page.locator('.map-overlay--open');
const back = () => page.evaluate(() => window.spBack());

await page.waitForFunction(() => window.spBack);
assert.equal(await back(), false, 'nothing open: Android goes back a page');
await page.getByRole('button', { name: 'Open map' }).first().click();
await map.waitFor();
assert.equal(await back(), true, 'the map takes Back');
await map.waitFor({ state: 'detached', timeout: 2000 });
assert.ok(page.url().endsWith('/about'), 'on the page it was opened from');
assert.equal(await back(), false, 'the next Back is the page\'s');

assert.deepEqual(errors, []);
await browser.close();
log('phone-back: ok');
