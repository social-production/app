// "A new version is ready" waits while you sign up or log in: on a new phone it came up over the
// 24 words (26 Dec 2026). Run by ../oddities.mjs.
import assert from 'node:assert/strict';

export default (test) => {
  const at = (page, path) => page.evaluate((p) => window.show('app-update', 'offer', p), path);
  const offer = (page) => page.getByRole('heading', { name: 'A new version is ready' });

  for (const [device, size] of [['phone', { width: 390, height: 844 }], ['computer', { width: 1280, height: 800 }]]) {
    test(`updating: no offer while signing up, on a ${device}`, async (page) => {
      await page.setViewportSize(size);
      await at(page, '/');
      await offer(page).waitFor({ timeout: 2000 });
      await at(page, '/onboarding');
      await page.waitForTimeout(400);
      assert.equal(await offer(page).count(), 0);
    });
  }
};
