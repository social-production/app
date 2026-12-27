// With a phone's keyboard open the field you type in stays in sight, above the buttons (seen on a real
// phone, 27 Dec 2026: Next covered the title of a new proposal). Android makes the page smaller for its
// keyboard, which a smaller window stands in for.
//   node tests/e2e/keyboard.mjs http://localhost:4174
import assert from 'node:assert/strict';

import { BASE, browser, device, errors, log, signUp } from './lib.mjs';

const open = { width: 360, height: 740 };
const page = await device({ viewport: open });
await signUp(page, `keys_${Date.now().toString(36).slice(-5)}`);
for (const kind of ['project', 'thread', 'post', 'channel', 'help-request']) {
  await page.setViewportSize(open);
  await page.goto(`${BASE}/create/${kind}`);
  const fields = page.locator('.overlay-root :is(input[type="text"], input:not([type]), textarea):visible');
  await fields.first().waitFor({ timeout: 60_000 });
  const count = await fields.count();
  for (let i = 0; i < count; i++) {
    await page.setViewportSize(open);
    await fields.nth(i).click();
    for (const height of [420, 340]) {
      await page.setViewportSize({ ...open, height });
      await page.waitForTimeout(400);
      const covered = await fields.nth(i).evaluate((el) => {
        const box = el.getBoundingClientRect();
        const at = (part) => document.elementFromPoint(box.left + box.width / 2, box.top + box.height * part);
        return [0.1, 0.5, 0.9].filter((part) => at(part) !== el);
      });
      assert.deepEqual(covered, [], `new ${kind}, field ${i + 1}, ${height} px left`);
    }
  }
  log(`new ${kind}: ${count} fields stay in sight`);
}
assert.deepEqual(errors, [], 'no page errors');
await browser.close();
log('keyboard: ok');
