// The Platform channel and its moderators (ADR 0095), and deactivating an account (ADR 0088).
// Founder two follows /platform (the first follow writes the fixed channel), opens Moderators,
// volunteers (with nobody active last week the quorum is 0, so they are seated at once, as on
// web), then steps down. A new person sees the board from the rail's link without Volunteer
// (everyone starts Full), deletes their account from Settings, and can't sign in again: logging in
// needs a capability grant on the directory chain, which deactivation closed (ADR 0088).
//   node tests/e2e/platform.mjs http://localhost:4174 [screenshot dir]
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  agreeIfAsked,
  BASE,
  browser,
  device,
  errors,
  log,
  onboarding,
  phraseSignIn,
  signUp,
} from "./lib.mjs";

const [, two] = JSON.parse(
  readFileSync(new URL("./fixtures/dev-founders.json", import.meta.url)),
);
const stamp = Date.now().toString(36).slice(-4);
const shots = process.argv[3];

const ann = await device({ viewport: { width: 390, height: 844 } });
await phraseSignIn(ann, two.phrase.split(" "));
await ann.goto(`${BASE}/platform`);
await ann
  .getByRole("heading", { name: "Platform" })
  .waitFor({ timeout: 60_000 });
await ann.getByText("The channel for the whole network.").waitFor();
const leave = ann.getByRole("button", { name: "Leave platform" });
if (!(await leave.count()))
  await ann.getByRole("button", { name: "Join platform" }).click();
await leave.waitFor({ timeout: 120_000 });
log("founder two follows the Platform channel");

await ann.getByRole("button", { name: "Moderators" }).click();
const sheet = ann.getByRole("dialog", { name: "Moderators" });
await sheet.getByRole("heading", { name: "Moderators" }).waitFor();
const volunteer = sheet.getByRole("button", { name: "Volunteer as moderator" });
const stepDown = sheet.getByRole("button", { name: "Step down", exact: true });
const confirm = async (title, button) => {
  const ask = ann.getByRole("dialog", { name: title });
  await ask.getByRole("button", { name: button, exact: true }).click();
  await ask.waitFor({ state: "detached", timeout: 60_000 });
};
const withdraw = sheet.getByRole("button", { name: "Withdraw", exact: true });
await volunteer.or(stepDown).or(withdraw).waitFor({ timeout: 60_000 });
// A founder starts seated (founding seats, ADR 0135); a rerun may find them a candidate.
// Your own row is marked; dev founders have no profile on a local node, so it reads "Unnamed".
if (!(await volunteer.count())) await sheet.locator(".board-row.you").first().waitFor();
if (shots) await ann.screenshot({ path: `${shots}/moderators.png` });
if (await stepDown.count()) {
  await stepDown.click();
  await confirm("Step down as moderator?", "Step down");
  await sheet.getByText("You stepped down.").waitFor({ timeout: 60_000 });
  log("a seated founder steps down");
} else if (await withdraw.count()) {
  await withdraw.click();
  await confirm("Withdraw your candidacy?", "Withdraw");
}
await volunteer.waitFor({ timeout: 60_000 });
await volunteer.click();
await confirm("Volunteer as moderator?", "Volunteer");
// Founders were active this week, so a seat needs votes now: they stand as a candidate (or,
// on a node where nobody was active, are seated at once).
await sheet
  .getByText("You're seated.")
  .or(sheet.getByText(/needs \d+ more votes?/))
  .first()
  .waitFor({ timeout: 60_000 });
if (await stepDown.count()) {
  await stepDown.click();
  await confirm("Step down as moderator?", "Step down");
} else {
  await withdraw.click();
  await confirm("Withdraw your candidacy?", "Withdraw");
}
await volunteer.waitFor({ timeout: 60_000 });
log("volunteering, then leaving the board again");

const bob = await device({ viewport: { width: 390, height: 844 } });
const name = `Leaver${stamp}`;
const words = await signUp(bob, name);
await bob.goto(`${BASE}/platform?board=1`);
await bob
  .getByRole("heading", { name: "Moderators" })
  .waitFor({ timeout: 60_000 });
await bob
  .getByText(/No moderators yet|seated · /)
  .first()
  .waitFor({
    timeout: 60_000,
  });
// Everyone starts Full (ADR 0118), so a newcomer may volunteer too.
await bob
  .getByRole("button", { name: "Volunteer as moderator" })
  .waitFor({ timeout: 60_000 });
log("a newcomer sees the board and may volunteer");

await bob.goto(`${BASE}/settings`);
await bob.getByRole("button", { name: "Delete account" }).click();
const deactivate = bob.getByRole("dialog", { name: "Delete account" });
await deactivate.getByLabel("Type your name to confirm").fill(name);
await deactivate.getByRole("button", { name: "Delete account" }).click();
await bob
  .locator('.shell[data-signed-in="false"]')
  .waitFor({ timeout: 60_000 });
log("deactivating signs them out");

await onboarding(bob);
await bob.getByRole("tab", { name: "Log in" }).click();
await bob.getByLabel("Recovery phrase").fill(words.join(" "));
await agreeIfAsked(bob);
await bob.getByRole("button", { name: "Log in", exact: true }).click();
await bob
  .getByText("This account was deactivated, so it can no longer sign in.")
  .waitFor({
    timeout: 120_000,
  });
await bob
  .locator('.shell[data-signed-in="false"]')
  .waitFor({ timeout: 60_000 });
log("a deactivated account cannot sign in again");

assert.deepEqual(errors, []);
await browser.close();
log("platform: ok");
