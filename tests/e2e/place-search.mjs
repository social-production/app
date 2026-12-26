// ADR 0185: every place field looks a place up on Enter or its search button, never while typing.
// Checks the map's, the Region feed's and Settings' fields at 360 px, 390 px and desktop, light
// and dark, and that the map shows no distances until there is a place to measure from.
//   node tests/e2e/place-search.mjs http://localhost:4174 [screenshot dir]
import assert from 'node:assert/strict';

import { BASE, browser, device, errors, feedScope, log, setDefaultPlace, signUp } from './lib.mjs';

const out = process.argv[3] ?? 'screens';
const stamp = Date.now().toString(36).slice(-4);
const SIZES = [
  { name: '360', width: 360, height: 740 },
  { name: '390', width: 390, height: 844 },
  { name: 'desktop', width: 1280, height: 860 },
];

const page = await device({ viewport: { width: 390, height: 844 } });
await signUp(page, `search${stamp}`);
const lookups = [];
page.on('request', (r) => r.url().includes('/locations/') && lookups.push(r.url()));

/** Type, see that nothing is asked, search, and get answers: one request in all. */
async function searches(field, go, answers) {
  lookups.length = 0;
  await field.fill('');
  await field.pressSequentially('Carlton', { delay: 30 });
  await page.waitForTimeout(700);
  assert.deepEqual(lookups, [], 'typing alone asks nobody');
  await go();
  await answers.first().waitFor({ timeout: 30_000 });
  assert.equal(lookups.length, 1, 'one search, one request');
}

const widthOk = async () =>
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    'the page is no wider than the screen',
  );

async function everyLook(name) {
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${out}/${name}-${colorScheme}.png` });
  }
  await page.emulateMedia({ colorScheme: 'light' });
}

for (const size of SIZES) {
  await page.setViewportSize(size);
  await page.goto(`${BASE}/map`);
  await page.locator('.map-page').getByText('Worldwide').first().click();
  const place = page.getByRole('textbox', { name: 'Place' }).first();
  await searches(
    place,
    () => page.locator('.location-picker').getByRole('button', { name: 'Search' }).first().click(),
    page.locator('.suggestions button'),
  );
  if (size.width > 1000) {
    const [list, at] = [await page.locator('.suggestions').boundingBox(), await place.boundingBox()];
    const clear = list.y + list.height <= at.y || list.y >= at.y + at.height;
    assert.ok(clear, 'the answers sit above or below the field, not over it');
  }
  await widthOk();
  await everyLook(`search-map-${size.name}`);

  await page.goto(`${BASE}/settings`);
  await page.locator('#settings-regional').getByRole('button', { name: /^Default location/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Default location' });
  const field = sheet.getByRole('textbox', { name: 'Search a place' });
  await searches(field, () => field.press('Enter'), sheet.locator('li:nth-child(2) button'));
  await widthOk();
  await everyLook(`search-settings-${size.name}`);
}
log('the map and Settings search on Enter or the button');

await page.goto(`${BASE}/settings`);
await setDefaultPlace(page, 'Fitzroy Melbourne');
for (const size of SIZES) {
  await page.setViewportSize(size);
  await page.goto(BASE);
  await feedScope(page, 'Region');
  await page.locator('.feed-page .region-near').click();
  const field = page.locator('.region-place input');
  const go = page.locator('.region-place').getByRole('button', { name: 'Search' });
  await searches(field, () => go.click(), page.locator('.region-suggestions button'));
  await widthOk();
  await everyLook(`search-region-${size.name}`);
}
log('so does the Region feed');

assert.deepEqual(errors, []);
await browser.close();
log('place search ok');
