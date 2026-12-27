// A network reset that keeps what people wrote (ADR 0188), with real browsers and a real seed node
// that restarts on the same data folder. Ann starts a public project and writes to Bob; Bob answers.
// Their pages stay open while the seed restarts with the next version, whose networks are new ones.
// Then both are still signed in, and see the project, its chat and their messages.
//   KEEP=/tmp/kept bash scripts/kept-seed.sh                  (first terminal)
//   node tests/e2e/kept-reset.mjs http://localhost:4174      (second; it says when to restart)
//   stop the first, then: KEEP=/tmp/kept NEXT=1 bash scripts/kept-seed.sh
//   touch /tmp/kept/restarted                                 (once /readyz answers)
import assert from "node:assert/strict";
import { existsSync, mkdirSync } from "node:fs";

import {
  BASE,
  browser,
  device,
  errors,
  keyOf,
  log,
  messageFromProfile,
  pickScopeTag,
  signUp,
} from "./lib.mjs";

const restarted = process.env.RESTARTED ?? "/tmp/kept/restarted";
const out = process.argv[3] ?? "screens";
mkdirSync(out, { recursive: true });
const stamp = Date.now().toString(36).slice(-4);
const [annName, bobName] = [`ann_${stamp}`, `bob_${stamp}`];
const channel = `seeds${stamp}`;
const title = `Seed library ${stamp}`;
const hello = `Hello Bob, want to swap seeds? ${stamp}`;
const answer = `Yes please, Ann ${stamp}`;
const said = `The shelves are up ${stamp}`;

const bubble = (page, text) =>
  page.locator(".chat-log").getByText(text).first();

async function send(page, text) {
  await page.getByRole("textbox", { name: "Write a message..." }).fill(text);
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await bubble(page, text).waitFor({ timeout: 60_000 });
}

/** Open the chat with `name` from the Messages list. */
async function openChat(page, name) {
  for (let i = 0; i < 30; i++) {
    await page.goto(`${BASE}/messages`);
    const row = page.locator(".conversation-row", { hasText: name }).first();
    if (
      await row.waitFor({ timeout: 12_000 }).then(
        () => true,
        () => false,
      )
    )
      return row.click();
    await page.screenshot({ path: `${out}/kept-waiting.png` });
  }
  throw new Error(`no chat with ${name}`);
}

/** The project from the feed, at whatever address it has now. */
async function openProject(page) {
  for (let i = 0; i < 40; i++) {
    await page.goto(BASE);
    const card = page
      .locator(".project-card", { hasText: title })
      .locator("a.title");
    if (
      await card
        .first()
        .waitFor({ timeout: 10_000 })
        .then(
          () => true,
          () => false,
        )
    ) {
      await card.first().click();
      return page
        .getByRole("heading", { name: title })
        .waitFor({ timeout: 120_000 });
    }
  }
  throw new Error(`${title} is not in the feed`);
}

async function createProject(page) {
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await page.getByRole("menuitem", { name: /Channel/ }).click();
  await page.getByLabel(/Channel handle/).fill(channel);
  await page.getByLabel(/Description/).fill("Seed saving and swaps.");
  await page.getByRole("button", { name: "Create channel" }).click();
  await page
    .getByRole("heading", { name: channel })
    .waitFor({ timeout: 120_000 });
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await page.getByRole("menuitem", { name: /Proposal/ }).click();
  await page.getByLabel("Title").fill(title);
  await page
    .getByLabel("What do you propose?")
    .fill("Share seeds between gardens.");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await pickScopeTag(page, "Search channels and communities", channel);
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("radio", { name: /Online/ }).check();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Publish proposal" }).click();
  await page
    .getByRole("heading", { name: title })
    .waitFor({ timeout: 120_000 });
}

// What a failed check saw.
process.on("uncaughtException", async (error) => {
  console.error(error);
  for (const [name, page] of [
    ["ann", ann],
    ["bob", bob],
  ])
    await page
      ?.screenshot({ path: `${out}/kept-failed-${name}.png` })
      .catch(() => undefined);
  process.exit(1);
});

let ann, bob;
ann = await device();
await signUp(ann, annName);
bob = await device();
await signUp(bob, bobName);
const bobKey = await keyOf(bob);
log("two accounts");
await ann.goto(BASE);
await createProject(ann);
const before = ann.url();
await openProject(bob);
await bob.getByRole("button", { name: "Join project" }).click();
await bob
  .getByRole("button", { name: "More actions" })
  .waitFor({ timeout: 60_000 });
log("a project with two members");
await ann.goto(`${BASE}/profile/${bobKey}`);
await messageFromProfile(ann, bobName, hello);
await openChat(bob, annName);
await bubble(bob, hello).waitFor({ timeout: 60_000 });
await send(bob, answer);
// A message shows while it is still being sent: stopping the seed then would lose it.
await openChat(ann, bobName);
await bubble(ann, answer).waitFor({ timeout: 60_000 });
log("and a chat");

log("RESTART the seed on its data with NEXT=1, then touch", restarted);
while (!existsSync(restarted)) await ann.waitForTimeout(1000);

const t0 = Date.now();
await openChat(ann, bobName);
await bubble(ann, answer).waitFor({ timeout: 180_000 });
await bubble(ann, hello).waitFor({ timeout: 10_000 });
log(
  `Ann is still signed in and has the chat, ${Math.round((Date.now() - t0) / 1000)} s after`,
);
await ann.screenshot({ path: `${out}/kept-chat.png` });
await send(ann, said);
await openChat(bob, annName);
await bubble(bob, said).waitFor({ timeout: 120_000 });
log("the chat goes on");
await openProject(bob);
assert.notEqual(bob.url(), before, "its network is a new one");
await bob
  .getByRole("button", { name: "2 members", exact: true })
  .waitFor({ timeout: 60_000 });
await bob
  .getByRole("button", { name: "More actions" })
  .waitFor({ timeout: 60_000 });
await bob.screenshot({ path: `${out}/kept-project.png` });
log("Bob is still a member of the project");
await ann.goto(`${BASE}/profile/${bobKey}`);
await ann.getByText(bobName).first().waitFor({ timeout: 60_000 });
log("and still has his name");
assert.deepEqual(errors, [], "no page errors");
await browser.close();
