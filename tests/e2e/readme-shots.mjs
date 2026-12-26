// The README's walkthrough pictures: one project, the Footscray community kitchen, from
// proposal to sharing what it made, on a local seed node with the two dev founders.
//   node tests/e2e/readme-shots.mjs http://localhost:4174 docs/screenshots/walkthrough
// Each step saves a light phone shot (390 × 844, 2×) named after the step.
import { mkdirSync, writeFileSync } from "node:fs";

import { createActivity } from "./activityWizard.mjs";
import { BASE, addPlan, log } from "./lib.mjs";
import {
  advanceTo,
  approvePlan,
  createEvent,
  signInFounders,
  until,
} from "./event-flow.mjs";

const out = process.env.E2E_OUT ?? process.argv[3] ?? "screens";
mkdirSync(out, { recursive: true });
const title = "Footscray community kitchen";
const item = "Family meals";

const { ann, bob } = await signInFounders({ width: 390, height: 844 });

/** A username instead of "Unnamed" (Settings › Profile). */
async function rename(page, name) {
  await page.goto(`${BASE}/settings#settings-profile`);
  await page.getByRole("button", { name: /^Username/ }).click();
  await page.getByRole("textbox", { name: "Username" }).fill(name);
  await page.getByRole("button", { name: "Save profile" }).click();
  await page.getByText("Saved.").waitFor({ timeout: 60_000 });
}
await rename(ann, "maya");
await rename(bob, "jordan");

// The project's channel.
if (!process.env.WALK_URL) {
  await ann.goto(BASE);
  await ann.getByRole("button", { name: "Create", exact: true }).click();
  await ann.getByRole("menuitem", { name: /Channel/ }).click();
  await ann.getByLabel(/Channel handle/).fill("food");
  await ann
    .getByLabel(/Description/)
    .fill("Growing, cooking and sharing food.");
  await ann.getByRole("button", { name: "Create channel" }).click();
  // A second run on the same seed finds the channel already made.
  await ann
    .getByRole("heading", { name: "food" })
    .waitFor({ timeout: 60_000 })
    .catch(() => log("the food channel exists already"));
}

/** The nth dot (1–10) of an importance scale inside `scope`. */
const dot = (scope, n) => scope.locator(".dots button").nth(n - 1);
const takePart = (page) =>
  page
    .getByRole("tab", { name: /^(Take part|Participation)$/ })
    .click({ timeout: 120_000 });
const next = (wizard) =>
  wizard.getByRole("button", { name: "Next", exact: true }).click();

/** A step's picture: settle, then hide the boot shell and any toast. */
async function shot(page, name) {
  await page.waitForTimeout(2500);
  await page.evaluate(() =>
    document
      .querySelectorAll("#boot-shell, .toast-host")
      .forEach((n) => n.remove()),
  );
  await page.screenshot({ path: `${out}/${name}.png` });
  log(`saved ${name}`);
}

// WALK_URL resumes on a project an earlier run took to Activity (steps 4–5 only).
let url = process.env.WALK_URL;
if (!url) {
  // 1. Propose: what it is, where, and why.
  url = await createEvent(
    ann,
    bob,
    title,
    null,
    "Cook big batches together once a week at Footscray Market and share the meals with anyone who needs one. Bring a knife, an apron or just yourself.",
    "food",
  );
  await ann.goto(url);
  await shot(ann, "1-propose");

  // 2. Decide: the values plans will be judged against, rated by everyone.
  await ann.reload();
  await takePart(ann);
  for (const [value, score] of [
    ["Nobody pays for a meal", 10],
    ["Mostly local produce", 7],
  ]) {
    await ann.getByRole("button", { name: "Add value" }).click();
    const sheet = ann.getByRole("dialog", { name: "Add value" });
    await sheet.getByPlaceholder(/^Add a value/).fill(value);
    await dot(sheet, score).click();
    await sheet.getByRole("button", { name: "Add value" }).click();
    await sheet.waitFor({ state: "hidden", timeout: 60_000 });
    await ann
      .locator(".value-card", { hasText: value })
      .waitFor({ timeout: 60_000 });
  }
  await until(
    bob,
    () => bob.locator(".value-card", { hasText: "Mostly local produce" }),
    "the values",
  );
  await takePart(bob);
  await dot(
    bob.locator(".value-card", { hasText: "Nobody pays for a meal" }),
    9,
  ).click();
  await ann.reload();
  await takePart(ann);
  await shot(ann, "2-decide");

  /** File a plan through the wizard's shared tail: who it answers, one stage, propose. */
  async function plan(kind, planTitle, about, stage, methods = null) {
    await ann.reload();
    await takePart(ann);
    await addPlan(ann, kind);
    const wizard = ann.getByRole("dialog", { name: new RegExp(kind, "i") });
    await wizard
      .getByLabel(/^Title/)
      .first()
      .fill(planTitle);
    await wizard
      .getByLabel(/^Description/)
      .first()
      .fill(about);
    if (!methods) await next(wizard); // → plan type
    await next(wizard); // → where
    await wizard
      .getByRole("textbox", { name: "Place" })
      .fill("Footscray Market");
    await next(wizard);
    if (methods) {
      const group = wizard.getByRole("group", { name: "Distribution methods" });
      for (const m of methods)
        await group.getByRole("checkbox", { name: m }).click();
      await next(wizard);
    }
    await wizard
      .getByLabel("Support it answers")
      .fill("Both values: free meals, local produce.");
    await next(wizard);
    await wizard.getByPlaceholder("Harvest Friday").fill(stage[0]);
    await wizard.getByPlaceholder("What happens in this stage?").fill(stage[1]);
    await next(wizard);
    await wizard.getByRole("button", { name: "Propose plan" }).click();
    await ann
      .locator(".plan-card", { hasText: planTitle })
      .waitFor({ timeout: 120_000 });
  }

  // 3. Plan: a production plan, voted on against the values.
  await advanceTo(ann, bob, "Plan");
  const cooking = "Thursday batch cooking";
  await plan(
    "Production plan",
    cooking,
    "Buy from the market stalls on Thursday morning and cook soup, curry and bread for 60.",
    ["Cook day", "Shop at 9, cook from 10, pack by 2."],
  );
  await shot(ann, "3-plan");
  await approvePlan(ann, bob, cooking);
  await advanceTo(ann, bob, "Distribution Plan");
  const sharing = "Meals for anyone";
  await plan(
    "Distribution plan",
    sharing,
    "Anyone can ask for a meal; first come, first served.",
    ["Hand-out", "Meals go out from the market from 4."],
    [/First come, first served/],
  );
  await approvePlan(ann, bob, sharing);
  await advanceTo(ann, bob, "Activity");
  writeFileSync(`${out}/project-url.txt`, url);
}
await ann.goto(url);
await bob.goto(url);

// 4. Do the work: sessions on the calendar, each with the roles it needs.
/** Next Thursday (at least a day away) in the wizard's month calendar. */
async function pickThursday(page) {
  const day = new Date();
  day.setDate(day.getDate() + 1);
  while (day.getDay() !== 4) day.setDate(day.getDate() + 1);
  if (day.getMonth() !== new Date().getMonth())
    await page.getByRole("button", { name: "Next month" }).click();
  const cell = page
    .getByRole("grid")
    .last()
    .getByRole("button", {
      name: new RegExp(`Thursday.*\\b${day.getDate()}\\b`),
    });
  try {
    await cell.click({ timeout: 60_000 });
  } catch (error) {
    await page.screenshot({ path: `${out}/dbg-pick.png` });
    log(
      `grid labels: ${await page
        .getByRole("grid")
        .last()
        .getByRole("button")
        .evaluateAll((b) =>
          b.map((x) => x.getAttribute("aria-label")).join(" | "),
        )}`,
    );
    throw error;
  }
}
await ann.reload();
await takePart(ann);
// WALK_FROM=share reuses a project whose sessions are already planned.
const from = process.env.WALK_FROM ?? "";
for (const [name, start, end, role] of from
  ? []
  : [
      ["Market shop", "09:00", "10:00", "Shopper"],
      ["Cook up", "10:00", "14:00", "Cook"],
      ["Hand-out", "16:00", "18:00", "Server"],
    ]) {
  // "Add activity" alone, or "Add" with a menu once something else can be added too.
  const single = ann.getByRole("button", { name: "Add activity" });
  await single
    .or(ann.getByRole("button", { name: "Add", exact: true }))
    .first()
    .click({ timeout: 120_000 });
  if (!(await single.count()))
    await ann
      .locator(".phase-menu-item", { hasText: "A session, shift" })
      .click();
  await pickThursday(ann);
  await createActivity(ann, {
    title: name,
    start,
    end,
    usual: true,
    stage: true,
    role,
    maximum: 4,
  });
  await ann
    .locator(".activity-card, .agenda-row", { hasText: name })
    .first()
    .waitFor({ timeout: 120_000 });
}
await ann.reload();
await takePart(ann);
// Thursday's sessions, not today's empty day.
const thursday = new Date();
thursday.setDate(thursday.getDate() + 1);
while (thursday.getDay() !== 4) thursday.setDate(thursday.getDate() + 1);
// Week-strip cells are named by day number, plus a count once something is planned.
await ann
  .locator(".calendar-cell", { hasText: String(thursday.getDate()) })
  .getByText(String(thursday.getDate()), { exact: true })
  .first()
  .click({ timeout: 120_000 });
await ann
  .locator(".activity-card, .agenda-row", { hasText: "Hand-out" })
  .first()
  .waitFor({ timeout: 120_000 });
await shot(ann, "4-do");

// 5. Share what's made: a batch everyone confirms, and a list of who'd like one.
const row = (page) => page.locator(".stock-row", { hasText: item }).first();
// WALK_FROM=vote: the batch is already proposed.
if (from === "vote") {
  await ann.getByRole("radio", { name: /^Produced/ }).click();
  await ann.waitForTimeout(8000);
  await ann.screenshot({ path: `${out}/dbg-ann-produced.png` });
} else {
  await ann.getByRole("button", { name: "Add", exact: true }).click();
  await ann.getByRole("button", { name: /Produced for distribution/ }).click();
  const batch = ann.getByRole("dialog", { name: "Produced for distribution" });
  await batch.getByRole("textbox", { name: "What", exact: true }).fill(item);
  await batch.getByLabel("Amount").fill("60");
  await batch.getByLabel("Unit").fill("meals");
  await batch.getByRole("button", { name: "Propose" }).click();
  await batch.waitFor({ state: "hidden", timeout: 60_000 });
}
// Bob reloads until the batch reaches him on the Produced tab.
for (let i = 0; ; i++) {
  await bob.goto(ann.url().split("#")[0]);
  await takePart(bob);
  // The Produced tab appears once the batch has reached this node.
  await bob
    .getByRole("radio", { name: /^Produced/ })
    .click({ timeout: 20_000 })
    .catch(() => {});
  if (
    await row(bob)
      .waitFor({ timeout: 15_000 })
      .then(
        () => true,
        () => false,
      )
  )
    break;
  if (i > 12) {
    await bob.screenshot({ path: `${out}/dbg-bob.png` });
    await ann.reload();
    await takePart(ann);
    await ann
      .getByRole("radio", { name: /^Produced/ })
      .click()
      .catch(() => {});
    await ann.screenshot({ path: `${out}/dbg-ann.png` });
    throw new Error("timed out waiting for the batch");
  }
}
await row(bob).locator(".stock-chip").click();
await bob
  .getByRole("dialog", { name: new RegExp(`Confirm: .*${item}`) })
  .locator(".choice-bar .choice.yes")
  .click();
await bob
  .getByRole("dialog")
  .getByRole("button", { name: "I’d like one" })
  .first()
  .click({ timeout: 120_000 });
await bob.keyboard.press("Escape");
await ann.reload();
await takePart(ann);
await ann.getByRole("radio", { name: /^Produced/ }).click();
await row(ann).waitFor({ timeout: 120_000 });
await shot(ann, "5-share");
log("done");
process.exit(0);
