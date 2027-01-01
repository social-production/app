// Pull down to reload (ADR 0206), with real touches (the browser's own touch input): it reads the
// page again without loading the app again, and doesn't fire by accident.
//   node tests/e2e/pull-to-reload.mjs http://localhost:4174 <accounts file>
// Run it after demo-assets.mjs, with the same accounts file.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";

import {
  agreeIfAsked,
  BASE,
  browser,
  errors,
  log,
  onboarding,
  signedIn,
} from "./lib.mjs";
import { busy, disc, phone, pullPoint, watchPage } from "./touchLib.mjs";

const file = process.argv[3];
const people = JSON.parse(readFileSync(file, "utf8"));
const manager =
  BASE +
  new URL(JSON.parse(readFileSync(`${file}.assets.json`, "utf8")).manager)
    .pathname;
const out = process.env.E2E_OUT ?? "screens";
mkdirSync(out, { recursive: true });
const slow = { timeout: 60_000 };

const failed = [];
async function middleOfMonth(page) {
  const box = await page.locator(".cal-month, .cal-week").first().boundingBox();
  return box && [box.x + box.width / 2, box.y + Math.min(box.height / 2, 120)];
}

for (const width of [360, 390]) {
  const { page, touch, drag } = await phone(width);
  await onboarding(page);
  await page.getByRole("tab", { name: "Log in" }).click();
  await page
    .getByLabel("Recovery phrase")
    .fill(people.find((p) => p.name === "priya_r").phrase);
  await agreeIfAsked(page);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await signedIn(page);

  // Everything that asks the network after `from`, to see that a pull reads and a slip doesn't.
  let sent = 0;
  page.on("websocket", (ws) => ws.on("framesent", () => sent++));
  await page.evaluate(() => (window.sameApp = true));

  const pages = {
    home: BASE,
    project: manager,
    messages: `${BASE}/messages`,
    notifications: `${BASE}/notifications`,
    commons: `${BASE}/assets`,
    channel: `${BASE}/channels/testing`,
    feedback: `${BASE}/feedback`,
    people: `${BASE}/people`,
    settings: `${BASE}/settings`,
    calendar: `${BASE}/calendar`,
    // Begun on its month or week, which turn sideways (a real phone, 1 Jan 2027: nothing happened).
    month: `${BASE}/calendar`,
  };
  for (const [name, url] of Object.entries(pages)) {
    await page.goto(url);
    await signedIn(page);
    await page.waitForTimeout(2500);
    await page.evaluate(() => (window.sameApp = true));
    sent = 0;
    const from = name === "month" ? await middleOfMonth(page) : await pullPoint(page);
    if (!from) {
      failed.push(`${width} px, ${name}: nowhere to pull`);
      continue;
    }
    const seen = {};
    const watched = await watchPage(page);
    await drag(from, [4, 170], async () => {
      seen.ready = await page.locator(".pull-disc.ready").count();
      if (name === "home" || name === "project")
        await page.screenshot({
          path: `${out}/pull-${name}-ready-${width}.png`,
        });
    });
    seen.busy = await busy(page)
      .waitFor({ timeout: 1500 })
      .then(
        () => 1,
        () => 0,
      );
    if (seen.busy && name === "home")
      await page.screenshot({ path: `${out}/pull-home-busy-${width}.png` });
    await disc(page).waitFor({ state: "detached", timeout: 25_000 });
    await page.waitForTimeout(500);
    // The page stays: no loading animation, never empty.
    const { loading, least } = await watched();
    const stays = loading === 0 && least > 0.7;
    const same = await page.evaluate(() => window.sameApp === true);
    const top = await page
      .locator(".main-frame")
      .evaluate((el) => el.style.top);
    if (!seen.ready || !seen.busy || !stays || !same || !sent || top)
      failed.push(
        `${width} px, ${name}: ${JSON.stringify({ ...seen, loading, least, same, sent, top })}`,
      );
  }
  log(`${width} px: pulled ${Object.keys(pages).length} pages`);

  // ---- When it must not fire ----
  const never = async (name, act) => {
    let shown = 0;
    await act(async () => void (shown = await disc(page).count()));
    if (shown || (await busy(page).count()))
      failed.push(`${width} px: it fired ${name}`);
  };
  await page.goto(BASE);
  await signedIn(page);
  await page.locator(".surface").first().waitFor(slow);
  await page.waitForTimeout(1500);
  await never("on a short pull", async () => {
    await drag([width / 2, 300], [0, 70]);
    await page.waitForTimeout(300);
  });
  await never("for a sideways swipe", (held) =>
    drag([width - 30, 420], [-140, 40], held),
  );
  await page.keyboard.press("Escape");
  await page.goto(BASE);
  await signedIn(page);
  await page.locator(".surface").first().waitFor(slow);
  await page.waitForTimeout(1500);
  await never("with two fingers", async (held) => {
    await touch("touchStart", [
      [120, 300],
      [220, 300],
    ]);
    for (let i = 1; i <= 8; i++)
      await touch("touchMove", [
        [120, 300 + i * 20],
        [220, 300 + i * 20],
      ]);
    await held();
    await touch("touchEnd", []);
  });
  await page.evaluate(() => scrollTo(0, 500));
  await page.waitForTimeout(300);
  if (await page.evaluate(() => scrollY > 100))
    await never("part way down the page", (held) =>
      drag([width / 2, 300], [0, 170], held),
    );
  else failed.push(`${width} px: the feed is too short to scroll`);
  await page.evaluate(() => scrollTo(0, 0));

  // A pop-up: Filters.
  await page.locator(".feed-tune").first().click(slow);
  await page.locator('[aria-modal="true"]').first().waitFor(slow);
  await never("inside a pop-up", (held) =>
    drag([width / 2, 500], [0, 170], held),
  );
  await never("on the page behind a pop-up", (held) =>
    drag([width / 2, 80], [0, 170], held),
  );
  await page.keyboard.press("Escape");

  // The map, over the page and as a page.
  await page.goto(`${BASE}/map`);
  await page.locator(".map-panel").first().waitFor(slow);
  await page.waitForTimeout(2000);
  await never("on the map", (held) => drag([width / 2, 300], [0, 170], held));
  await page.goto(BASE);
  await signedIn(page);
  await page.getByRole("button", { name: "Open map" }).click(slow);
  await page.waitForTimeout(2000);
  await never("on the map over the page", (held) =>
    drag([width / 2, 350], [0, 170], held),
  );

  // Typing: the phone's keyboard is up and what is written stays.
  await page.goto(`${BASE}/people`);
  await page.locator("#people-search").fill("ma", slow);
  await never("while typing", (held) => drag([width / 2, 420], [0, 170], held));
  assert.equal(await page.locator("#people-search").inputValue(), "ma");
  log(
    `${width} px: it stays away from pop-ups, maps, sideways swipes, typing and half way down`,
  );

  // The browser's own pull is off here, and back on where the page has none of its own.
  await page.goto(BASE);
  await signedIn(page);
  const own = () =>
    page.evaluate(
      () => getComputedStyle(document.documentElement).overscrollBehaviorY,
    );
  if ((await own()) !== "none")
    failed.push(`${width} px: the browser's own pull is still on`);
  await page.goto(`${BASE}/about`);
  await page.getByRole("tab", { name: /^How/ }).waitFor(slow);
  assert.equal(await own(), "auto");
  await page.context().close();
}

// A mouse on a wide screen pulls nothing: it selects text there.
{
  const wide = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
  });
  const page = await wide.newPage();
  await page.goto(BASE);
  await page.locator(".surface").first().waitFor(slow);
  await page.waitForTimeout(1500);
  const before = await page.locator(".main-frame").boundingBox();
  await page.mouse.move(700, 200);
  await page.mouse.down();
  await page.mouse.move(700, 420, { steps: 12 });
  if (
    (await disc(page).count()) ||
    (await page.locator(".main-frame").boundingBox()).y !== before.y
  )
    failed.push("1920 px: a mouse pulled the page");
  await page.mouse.up();
  await page.mouse.wheel(0, -600);
  await page.waitForTimeout(300);
  if (await disc(page).count()) failed.push("1920 px: the wheel pulled the page");
  await wide.close();
  log("1920 px: a mouse and its wheel pull nothing");
}
for (const line of failed) log(line);
assert.equal(failed.length, 0, `${failed.length} pulls went wrong`);
assert.deepEqual(errors, [], "no page errors");
log("pull to reload ok");
await browser.close();
