// Steps for the demo asset set (ADR 0136 "Seed data", ADR 0139: dev network only). Each drives
// the real screens, so a run is also a walk through the asset flows.
import { BASE } from "../lib.mjs";

// The button waits for the holding bodies to load, minutes on a busy seed.
const patient = { timeout: 240_000 };
const slow = { timeout: 120_000 };

/** Apply as a holding body from the set-up guide; returns the body page's URL. */
export async function applyBody(
  page,
  { name, form, reg, where, stripe, bank },
) {
  await page.goto(`${BASE}/assets/guide`);
  // A label's name includes its hint (<small>), so match its start.
  const field = (label) => page.getByLabel(new RegExp(`^${label}`));
  await field("Legal name").fill(name);
  await field("Legal form").fill(form);
  await field("Registration number").fill(reg);
  await field("Where it may hold").fill(where);
  if (stripe) await field("Stripe payment link").fill(stripe);
  if (bank) await field("Bank details").fill(bank);
  await page.getByRole("checkbox", { name: /^On behalf of this body/ }).check();
  await page.getByRole("button", { name: "Send for a network vote" }).click();
  await page.waitForURL(/\/assets\/bodies\//, slow);
  return page.url();
}

/** Support or Oppose a body (a standing vote anyone in the network casts). */
export async function markBody(page, url, mark) {
  await page.goto(url);
  const button = page.getByRole("button", { name: new RegExp(`^(✓ )?${mark}$`) });
  await button.waitFor(slow);
  if ((await button.getAttribute("aria-pressed")) === "true") return;
  await button.click();
  await page.waitForFunction(
    (label) =>
      [...document.querySelectorAll(".answers button")].some(
        (b) =>
          b.textContent?.trim() === `✓ ${label}` &&
          b.getAttribute("aria-pressed") === "true",
      ),
    mark,
    slow,
  );
}

/** Wait until the body page shows `standing` ("Approved", "Network vote", …), reloading. */
export async function bodyShows(page, url, text) {
  for (let i = 0; i < 40; i++) {
    await page.goto(url);
    await page.locator(".assets-head").waitFor(slow);
    if (await page.locator(".assets-head", { hasText: text }).count()) return;
    await page.waitForTimeout(3000);
  }
  throw new Error(`the body never showed "${text}"`);
}

/** A purchaser opens the approved body's asset management project; returns its URL. */
export async function openManager(
  page,
  bodyUrl,
  place = "Northcote Town Hall",
) {
  await page.goto(bodyUrl);
  const go = page.getByRole("link", {
    name: "Open the commons management project",
  });
  const open = page.getByRole("button", {
    name: "Open the commons management project",
  });
  await go.or(open).first().waitFor(slow);
  if (await open.count()) {
    // Opening it asks where its things are kept (owner, 2026-12-19).
    const field = page.getByPlaceholder("Search the storage place");
    await field.fill(place);
    await field.press("Enter"); // places are searched on Enter (ADR 0185)
    const first = page
      .locator(
        ".location-picker .suggestions button, .location-portal .suggestions button",
      )
      .first();
    await first.waitFor({ timeout: 45_000 });
    await first.click();
    // …and, like every project, which channel it's shared in (owner, 2026-12-22).
    await page
      .getByRole("listbox", { name: "Channels and communities" })
      .getByRole("option")
      .first()
      .click();
    await open.click();
  } else await go.click();
  await page.waitForURL(/\/projects\//, slow);
  await page.locator(".project-detail h1").waitFor(slow);
  return page.url().split("?")[0];
}

export async function assetsTab(page, url) {
  await page.goto(url);
  await page.locator(".project-detail h1").waitFor(slow);
  await page.getByRole("tab", { name: /^(Assets|Commons)/ }).click();
  await page.locator(".assets-tab h2").first().waitFor(slow);
}

/** Record a gift in an asset management project (it counts once members vote it's here). */
export async function recordGift(
  page,
  url,
  { name, kind, count = 1, unit, note },
) {
  await assetsTab(page, url);
  await page
    .locator(".assets-tab")
    .getByRole("button", { name: "Record a gift" })
    .click();
  const sheet = page.getByRole("dialog", { name: "Record a gift" });
  await sheet.getByLabel("What it is").fill(name);
  if (kind) await sheet.getByLabel("Kind").selectOption({ label: kind });
  if (unit) {
    await sheet.getByRole("radio", { name: "By quantity" }).click();
    await sheet.getByLabel("Unit").fill(unit);
  }
  await sheet.getByLabel("How many").fill(String(count));
  if (note)
    await sheet
      .getByLabel("Who gave it, and its condition (optional)")
      .fill(note);
  await sheet.getByRole("button", { name: "Send for votes" }).click(patient);
  await closed(sheet);
}

/** Start a fund from any project's Assets tab. */
export async function startFund(
  page,
  url,
  { title, link, price, usedUp, manager },
) {
  await assetsTab(page, url);
  await page
    .locator(".assets-tab")
    .getByRole("button", { name: "Start a fund" })
    .first()
    .click();
  const sheet = page.getByRole("dialog", { name: "Start a fund" });
  await sheet.getByLabel("What to buy").fill(title);
  await sheet.getByLabel("Link to the price").fill(link);
  await sheet.getByLabel(/^Price/).fill(String(price));
  if (usedUp) await sheet.getByRole("radio", { name: "Used up" }).click();
  const keeper = sheet.getByLabel("Kept by (commons management project)");
  if (manager && (await keeper.count()))
    await keeper.selectOption({ label: manager });
  await sheet.getByRole("button", { name: "Send for votes" }).click(patient);
  await closed(sheet);
}

/** Wait for a sheet to close; if it doesn't, say what it shows (its error, usually). */
async function closed(sheet) {
  await sheet.waitFor({ state: "hidden", ...slow }).catch(async (e) => {
    const text = (await sheet.innerText().catch(() => "")).replace(
      /\n+/g,
      " | ",
    );
    throw new Error(`the sheet stayed open: ${text.slice(-400)}`, { cause: e });
  });
}

/** Vote Yes on every open vote in a project's dock (asset motions included), reloading. */
export async function voteAllYes(page, url, { want = 1 } = {}) {
  const row = () => page.locator(".vote-dock-row");
  for (let i = 0; i < 30; i++) {
    await page.goto(url);
    // The vote dock sits under Details (Take part has its own toolbar).
    await page.locator(".project-detail h1").waitFor(slow);
    await page.waitForTimeout(2000);
    if ((await row().count()) && (await openVotes(page)) >= want) return;
    await page.waitForTimeout(3000);
  }
  throw new Error("no open votes showed");
}

async function openVotes(page) {
  await page.locator(".vote-dock-row").click();
  const sheet = page.getByRole("dialog").last();
  const total = Number(
    (await page
      .locator(".vote-dock-count")
      .textContent()
      .catch(() => "1")) || 1,
  );
  let cast = 0;
  // A vote moves the sheet on to the next one not yet voted (or closes it), so press Next only
  // past one already voted; those count too, so a rerun finds its votes done.
  let seen = 0;
  for (let n = 0; n < 2 * total && (await sheet.isVisible()); n++) {
    const yes = sheet.locator(".choice.yes");
    if (await yes.count()) {
      await yes.click();
      cast++;
      await page.waitForTimeout(1500);
      continue;
    }
    if (++seen >= total) break;
    const next = sheet.locator(".vote-next");
    if (await next.count()) await next.click();
    else break;
  }
  await page.keyboard.press("Escape");
  // A vote waits five seconds for Undo (ADR 0190); the next person must find it cast. One that
  // came after the others had decided is refused, and stays with "Try again".
  const answered = () =>
    Object.keys(localStorage).filter((k) => k.startsWith("held-vote:")).length <=
    [...document.querySelectorAll("button")].filter((b) => b.textContent.trim() === "Try again").length;
  await page.waitForFunction(answered, null, slow);
  return Math.min(cast + seen, total);
}

/** A purchaser records a donation on a fund in the manager's Assets tab. */
export async function recordPayment(
  page,
  url,
  fund,
  { amount, donor, reference },
) {
  await assetsTab(page, url);
  const row = page.locator(".assets-tab .fund-cards li", { hasText: fund }).first();
  await row.getByRole("button", { name: /^Record a payment/ }).click();
  const sheet = page.getByRole("dialog", { name: "Record a payment" });
  await sheet.getByLabel(/^Amount/).fill(String(amount));
  if (donor)
    await sheet
      .getByLabel("Donor’s username (empty for a private donor)")
      .fill(donor);
  await sheet.getByLabel("Reference in your account").fill(reference);
  await sheet.getByRole("button", { name: "Record the payment" }).click();
  // A rerun finds payments it already recorded: the sheet refuses them, which is fine here.
  const again = sheet.getByText("That payment is already recorded.");
  await Promise.race([closed(sheet), again.waitFor(slow)]);
  if (await again.count()) await page.keyboard.press("Escape");
}

/** Request an asset for a project, found by searching the network's assets. */
export async function requestAsset(
  page,
  url,
  { asset, from = 1, days = 7, usedUp, why },
) {
  await assetsTab(page, url);
  await page
    .locator(".assets-tab")
    .getByRole("button", { name: "Borrow", exact: true })
    .first()
    .click();
  const sheet = page.getByRole("dialog", { name: "Borrow from the commons" });
  await sheet.getByLabel("What do you need?").fill(asset);
  await sheet.locator(".as-pick-row", { hasText: asset }).first().click(slow);
  if (usedUp) await sheet.getByRole("radio", { name: "Used up" }).click();
  const day = (n) =>
    new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
  await sheet.getByLabel("From", { exact: true }).fill(day(from));
  const back = sheet.getByLabel("Return by");
  if (await back.count()) await back.fill(day(from + days));
  if (why) await sheet.getByLabel("What it’s for (optional)").fill(why);
  await sheet
    .locator("label.as-check", { hasText: "borrowing waiver" })
    .click();
  await sheet
    .getByRole("button", { name: /^Ask to borrow/ })
    .click();
  const asked = page.getByRole("dialog", { name: /^Asked for / });
  await asked.waitFor(slow);
  await asked.getByRole("button", { name: "Close", exact: true }).click();
  await asked.waitFor({ state: "hidden", ...slow });
}
