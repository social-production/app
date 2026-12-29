// The About page's floating sections go away while you scroll down and come back when you scroll up, on a
// phone and on a computer, with the left panel open and closed (owner, 29 Dec 2026). Needs no account:
//   node tests/e2e/about-bar.mjs http://localhost:4174
import assert from "node:assert/strict";

import { BASE, browser, device, log } from "./lib.mjs";

const sizes = [
  { width: 360, height: 760 },
  { width: 390, height: 844 },
  { width: 1280, height: 900 },
  { width: 1920, height: 1080 },
];
const wrong = [];
for (const viewport of sizes)
  for (const panel of viewport.width > 1080 ? ["open", "closed"] : ["closed"]) {
    const page = await device({ viewport });
    await page.goto(`${BASE}/about`);
    const bar = page.locator(".about-page .tab-row");
    await bar.waitFor();
    if (viewport.width > 1080 && panel === "closed")
      await page.locator(".panel-toggle").first().click();
    const shown = async () => {
      await page.waitForTimeout(500);
      const under = await page
        .locator(".topbar")
        .evaluate((el) => Math.max(0, el.getBoundingClientRect().bottom));
      const box = await bar.boundingBox();
      return box.y + box.height > under;
    };
    const wheel = async (by) => {
      await page.mouse.move(viewport.width / 2, 500);
      for (let i = 0; i < 8; i++)
        (await page.mouse.wheel(0, by), await page.waitForTimeout(40));
    };
    const check = async (what, is, want) => {
      if ((await is) !== want)
        wrong.push(`${viewport.width} px, panel ${panel}: ${what}`);
    };
    await check("the sections show at the top", shown(), true);
    await wheel(120);
    await check(
      "they still cover the text after scrolling down",
      shown(),
      false,
    );
    await wheel(-30);
    await check("they don’t come back when scrolling up", shown(), true);
    await bar.getByRole("tab").nth(1).click();
    await page.waitForTimeout(500);
    const top = await page.evaluate(() =>
      Math.max(scrollY, document.querySelector(".main-content").scrollTop),
    );
    await check(
      `another section opens ${Math.round(top)} px down`,
      top < 5,
      true,
    );
    await page.context().close();
  }
await browser.close();
assert.deepEqual(wrong, []);
log("About’s sections hide on the way down at every size");
