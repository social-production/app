// "Help the network while charging" (ADR 0183) on the page alone: a stand-in for the phone answers
// what Android and the node would, so every state can be seen without one. Needs a served build of
// ui/, no seed node.   node tests/e2e/charging.mjs http://localhost:4175 <out dir>
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://localhost:4175";
const out = process.argv[3] ?? "screens";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const GB = 1024 ** 3;
const LANGUAGES = ["en", "ru", "es", "zh", "fr", "hi", "pt", "id", "bn", "ar"];

/** What the phone says in each state of the drawing, and in the ones it doesn't show. */
const STATES = {
  off: { on: false },
  waiting: { on: true },
  helping: { on: true, mayHelp: true, state: "helping", copyBytes: 1.2 * GB },
  full: { on: true, mayHelp: true, state: "full", copyBytes: 4.9 * GB },
  soon: { on: true, mayHelp: true },
  low: { on: true, state: "low", copyBytes: 3 * GB, freeBytes: 0.6 * GB },
  "waiting-copy": { on: true, copyBytes: 0.3 * GB },
  "off-copy": { on: false, copyBytes: 3 * GB },
};

/** Runs in the page before the app does. */
function phone({ said, android }) {
  const all = {
    on: false,
    limitGb: 5,
    mayHelp: false,
    freeBytes: 41.6 * 1024 ** 3,
    state: "waiting",
    copyBytes: 0,
    ownBytes: 310 * 1024 ** 2,
    ...said,
  };
  window.asked = [];
  window.phone = all;
  window.__HC_TAURI_HOLOCHAIN__ = {};
  window.__TAURI_INTERNALS__ = {
    transformCallback: () => 0,
    invoke: async (command, args) => {
      if (command === "account_state") return false;
      if (command === "charging_help") {
        const { state, copyBytes, ownBytes } = all;
        return { state, copyBytes, ownBytes };
      }
      if (command === "remove_network_copy") {
        window.asked.push([command, all.on]);
        await new Promise((done) => setTimeout(done, 800));
        all.copyBytes = 0;
        all.state = "waiting";
        return null;
      }
      if (command === "device_storage")
        return { mode: "slice", heldBytes: 1, limitGb: 20, fixed: false, version: "1" };
      if (command.startsWith("plugin:")) return null;
      throw new Error(`no ${command} here: ${JSON.stringify(args)}`);
    },
  };
  if (android)
    window.SpHelp = {
      state: () => {
        const { on, limitGb, mayHelp, freeBytes } = all;
        return JSON.stringify({ on, limitGb, mayHelp, freeBytes });
      },
      choose: (on, limitGb) => {
        window.asked.push(["choose", on, limitGb]);
        Object.assign(all, { on, limitGb });
      },
    };
}

async function open(said, { width = 390, scheme = "light", lang = "en", android = true, native = true } = {}) {
  const context = await browser.newContext({
    viewport: { width, height: 800 },
    colorScheme: scheme,
    locale: lang,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  if (native) await page.addInitScript(phone, { said, android });
  await page.goto(`${base}/network`);
  if (native) await page.locator(".network-page .segmented button").nth(1).waitFor();
  return page;
}

const device = (page) => page.locator(".network-page .segmented button").nth(1);

/** Nothing sticks out of the screen or is cut off. */
async function fits(page, name) {
  // The start screen and the tabs fade.
  await page.waitForTimeout(900);
  const wrong = await page.evaluate(() => {
    const bad = [];
    if (document.documentElement.scrollWidth > innerWidth) bad.push("the page scrolls sideways");
    for (const el of document.querySelectorAll(".charging-card *, .charging-sheet *, .confirm-card *")) {
      if (el.matches(".sr-only")) continue;
      const box = el.getBoundingClientRect();
      if (box.width && (box.left < -1 || box.right > innerWidth + 1)) bad.push(`outside: ${el.textContent}`);
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow === "hidden")
        bad.push(`cut off: ${el.textContent}`);
    }
    return bad;
  });
  assert.deepEqual(wrong, [], name);
}

async function pictures() {
  for (const [name, said] of Object.entries(STATES))
    for (const width of [360, 390])
      for (const scheme of ["light", "dark"]) {
        const page = await open(said, { width, scheme });
        await device(page).click();
        await page.locator(".charging-card").nth(1).waitFor();
        await fits(page, name);
        await page.screenshot({ path: `${out}/${name}-${width}-${scheme}.png` });
        if (name === "waiting") {
          await page.getByRole("button", { name: /Use at most/ }).click();
          await page.locator(".charging-limit").first().waitFor();
          await fits(page, "limit");
          await page.screenshot({ path: `${out}/limit-${width}-${scheme}.png` });
        }
        if (name === "full") {
          await page.getByRole("button", { name: /Remove copy/ }).click();
          await page.locator(".confirm-card").waitFor();
          await fits(page, "remove");
          await page.screenshot({ path: `${out}/remove-${width}-${scheme}.png` });
        }
        await page.context().close();
      }
}

async function languages() {
  for (const lang of LANGUAGES)
    for (const name of ["off", "helping", "full", "low"]) {
      const page = await open(STATES[name], { width: 360, lang });
      await device(page).click();
      await page.locator(".charging-card").nth(1).waitFor();
      await fits(page, `${name} in ${lang}`);
      await page.screenshot({ path: `${out}/lang-${lang}-${name}.png` });
      if (name === "full") {
        await page.locator("button.charging-row").first().click();
        await page.locator(".charging-limit").first().waitFor();
        await fits(page, `the limits in ${lang}`);
        await page.screenshot({ path: `${out}/lang-${lang}-limit.png` });
      }
      await page.context().close();
    }
}

/** What a tap asks the phone to do. */
async function taps() {
  const page = await open(STATES.off);
  await device(page).click();
  const asked = () => page.evaluate(() => window.asked);
  const flip = page.getByRole("switch", { name: "Help the network while charging" });
  assert.equal(await flip.getAttribute("aria-checked"), "false", "off as it comes");
  await flip.click();
  assert.deepEqual(await asked(), [["choose", true, 5]]);
  await page.getByText("Starts when you charge on Wi‑Fi").waitFor();
  await page.getByRole("button", { name: /Use at most/ }).click();
  await page.getByText("41 GB is free on this phone.").waitFor();
  await page.getByRole("radio", { name: /10 GB/ }).check();
  await page.getByRole("button", { name: "Save" }).click();
  assert.deepEqual((await asked()).at(-1), ["choose", true, 10]);

  // It starts to help by itself, and the page says so without being opened again.
  await page.evaluate(() =>
    Object.assign(window.phone, { mayHelp: true, state: "helping", copyBytes: 1.2 * 1024 ** 3 }),
  );
  await page.getByText("Helping now").waitFor({ timeout: 6000 });
  await page.getByText("1.2 of 10 GB").waitFor();

  // Turned off: it stops at once, and asks about the copy. Keeping it is possible.
  await flip.click();
  assert.deepEqual((await asked()).at(-1), ["choose", false, 10]);
  await page.getByText("Remove the copy too?").waitFor();
  await page.getByRole("button", { name: "Keep it" }).click();
  assert.equal((await asked()).at(-1)[0], "choose", "nothing is removed without a yes");

  await page.getByRole("button", { name: /Remove copy/ }).click();
  await page.locator(".confirm-card").getByRole("button", { name: "Remove copy" }).click();
  await page.getByText("Removing the copy…").waitFor();
  await page.getByText("Free up this space").waitFor({ state: "detached" });
  // It is off before anything is removed.
  assert.deepEqual((await asked()).at(-1), ["remove_network_copy", false]);
  await page.context().close();

  // Without a copy there is nothing to ask.
  const empty = await open(STATES.waiting);
  await device(empty).click();
  await empty.getByRole("switch").click();
  await empty.waitForTimeout(300);
  assert.equal(await empty.locator(".confirm-card").count(), 0);
  await empty.context().close();
}

/** iPhones and computers run the same app without Android's part; browsers have neither. */
async function elsewhere() {
  const other = await open({}, { android: false });
  await device(other).click();
  await other.getByText("How much this computer keeps").waitFor();
  assert.equal(await other.getByText("Help the network while charging").count(), 0);
  await other.context().close();
  const web = await open({}, { native: false });
  await web.waitForTimeout(3000);
  assert.equal(await web.getByText("Help the network while charging").count(), 0);
  await web.context().close();
}

for (const step of [taps, elsewhere, pictures, languages]) {
  await step();
  console.log(`ok ${step.name}`);
}
await browser.close();
