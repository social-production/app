// Signed out on a computer, light, dark and the language are behind the round button beside
// "Sign in / Sign up" (owner, 29 Dec 2026: "I can't find how to switch between light and dark
// mode"). Phones keep them in the More menu. It makes nothing, so it may run anywhere.
//   node tests/e2e/guest-look.mjs http://localhost:4174 [screens dir]
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

import { BASE, browser, device, errors, log } from './lib.mjs';

const out = process.argv[3] ?? 'screens';
mkdirSync(out, { recursive: true });
const NAME = 'Light, dark and language';
const theme = (page) => page.evaluate(() => document.documentElement.dataset.theme);

for (const width of [1100, 1440, 1920]) {
  const page = await device({ viewport: { width, height: 900 } });
  await page.goto(BASE);
  const button = page.getByRole('button', { name: NAME });
  await button.click({ timeout: 60_000 });
  const panel = page.getByRole('dialog', { name: NAME });
  const themes = panel.getByRole('radiogroup', { name: 'Theme' });
  for (const [name, is] of [['Dark', 'dark'], ['Light', 'light'], ['Dark', 'dark']]) {
    await themes.getByRole('radio', { name }).click();
    await page.waitForFunction((t) => document.documentElement.dataset.theme === t, is);
    assert.equal(await themes.getByRole('radio', { name }).getAttribute('aria-checked'), 'true');
  }
  const [box, under] = [await panel.boundingBox(), await button.boundingBox()];
  assert.ok(box.x >= 0 && box.x + box.width <= width && box.y >= under.y + under.height - 2, 'under the button');
  await page.screenshot({ path: `${out}/guest-look-${width}.png` });
  await page.keyboard.press('Escape');
  await panel.waitFor({ state: 'hidden' });
  await page.reload();
  await button.waitFor({ timeout: 60_000 });
  assert.equal(await theme(page), 'dark', 'the choice lasts');
  if (width === 1440) {
    await button.click();
    await panel.getByRole('button', { name: /^Language/ }).click();
    await page.getByRole('radio', { name: 'Français' }).click();
    await page.getByRole('button', { name: 'Clair, sombre et langue' }).waitFor({ timeout: 60_000 });
    await page.screenshot({ path: `${out}/guest-look-french.png` });
  }
  await page.context().close();
}
log('light, dark and the language change signed out, at 1100, 1440 and 1920 px');

const phone = await device({ viewport: { width: 390, height: 844 } });
await phone.goto(BASE);
await phone.getByRole('button', { name: 'More' }).click({ timeout: 60_000 });
assert.equal(await phone.getByRole('button', { name: NAME }).count(), 0);
await phone.getByRole('radio', { name: 'Dark' }).click();
assert.equal(await theme(phone), 'dark');
await phone.waitForTimeout(500);
await phone.screenshot({ path: `${out}/guest-look-390.png` });
log('phones keep theirs in the More menu');

assert.deepEqual(errors, []);
await browser.close();
log('guest look ok');
