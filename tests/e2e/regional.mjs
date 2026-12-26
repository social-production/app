// M6 phase 3c: web's Regional settings (ADR 0081). A new person searches a starting place
// and finds it again after a reload (it is kept on this device); turning on device location
// takes one position (a fake one in Fitzroy here) and names it by the gateway's reverse
// lookup. Nothing is guessed from the internet address, and the map without a place asks nobody
// (ADR 0185).
//   node tests/e2e/regional.mjs http://localhost:4174 [screenshot dir]
import assert from "node:assert/strict";

import { BASE, browser, errors, log, setDefaultPlace, signUp } from "./lib.mjs";

const out = process.argv[3] ?? "screens";
const stamp = Date.now().toString(36).slice(-4);
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  geolocation: { latitude: -37.8, longitude: 144.98 },
  permissions: ["geolocation"],
});
const page = await context.newPage();
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(BASE);
await signUp(page, `regional${stamp}`);

const section = page.locator("#settings-regional");
const row = section.getByRole("button", { name: /^Starting place/ });
const shown = async () =>
  (await row.locator(".set-row-value").innerText()).trim();
await page.goto(`${BASE}/settings`);
const label = await setDefaultPlace(page, "Brunswick Melbourne");
await page.reload();
await section
  .getByRole("heading", { name: "Regional" })
  .waitFor({ timeout: 60_000 });
assert.equal(await shown(), label);
log("the starting place stays after a reload:", label);

const gps = section.getByRole("switch", { name: "Device location" });
await gps.click();
await row.filter({ hasText: "Fitzroy" }).waitFor({ timeout: 30_000 });
assert.equal(await gps.getAttribute("aria-checked"), "true");
await section.screenshot({ path: `${out}/regional-390.png` });
log("device location named the fix:", await shown());

// The Home area is the other place: the commons asks for it until your profile has one.
const ask = page.getByRole("link", { name: "Add your home area" });
await page.goto(`${BASE}/assets`);
await ask.waitFor({ timeout: 60_000 });
await ask.click();
await page.locator("#settings-profile").getByRole("button", { name: /^Home area/ }).click();
const home = page.getByRole("dialog", { name: "Home area" });
await home.getByRole("textbox", { name: "Search a place" }).fill("Brunswick Melbourne");
assert.equal(await home.locator(".sheet-submit").isDisabled(), true, "typed is not picked");
await home.getByRole("textbox", { name: "Search a place" }).press("Enter");
await home.locator(".place-search-list li:nth-child(2) button").click({ timeout: 30_000 });
await home.locator(".sheet-submit").click();
await page.getByText("Saved.").waitFor({ timeout: 30_000 });
await page.goto(`${BASE}/assets`);
await page.getByText("No holding body covers").waitFor({ timeout: 60_000 });
assert.equal(await ask.count(), 0);
log("the commons knows the Home area you added");

// Without a place the map shows the world: no lookup, no question to the device.
const asked = [];
page.on("request", (r) => r.url().includes("/locations/") && asked.push(r.url()));
await page.evaluate(() => {
  for (const key of Object.keys(localStorage))
    if (key.startsWith("sp_default_location_")) localStorage.removeItem(key);
});
await page.addInitScript(() => {
  window.positionAsked = 0;
  const real = navigator.geolocation.getCurrentPosition.bind(navigator.geolocation);
  navigator.geolocation.getCurrentPosition = (...args) => {
    window.positionAsked++;
    real(...args);
  };
});
await page.goto(`${BASE}/map`);
await page.getByText("Worldwide").first().waitFor({ timeout: 60_000 });
await page.waitForTimeout(2000);
await page.screenshot({ path: `${out}/map-no-place-390.png` });
assert.deepEqual(asked, [], "the map asked for a place by itself");
assert.equal(await page.evaluate(() => window.positionAsked), 0);
log("the map without a place shows the world and asks nobody");

assert.deepEqual(errors, []);
await browser.close();
log("regional ok");
