// Pulling a page down brings what somebody else changed since it opened (ADR 0206), never the
// answers the device kept (ADR 0205). The page stays on screen and changes in one go; when the
// server doesn't answer it stays as it was and the arrow goes.
//   node tests/e2e/pull-is-fresh.mjs http://localhost:4174 <accounts file>
// Run it after demo-assets.mjs, with the same accounts file.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  agreeIfAsked,
  BASE,
  browser,
  device,
  errors,
  ensureTestChannel,
  log,
  onboarding,
  phraseSignIn,
  signedIn,
  TEST_CHANNEL,
} from "./lib.mjs";
import { comment, thread } from "./demo/social.mjs";
import { busy, disc, phone, pullPoint, watchPage } from "./touchLib.mjs";

const people = JSON.parse(readFileSync(process.argv[3], "utf8"));
const words = (name) => people.find((p) => p.name === name).phrase;
const stamp = Date.now().toString(36).slice(-5);
const slow = { timeout: 60_000 };

const { page, drag } = await phone(390);
// The server can fall silent, as on a train.
let silent = false;
await page.routeWebSocket(/localhost:80\d\d/, (socket) => {
  const server = socket.connectToServer();
  socket.onMessage((m) => silent || server.send(m));
  server.onMessage((m) => silent || socket.send(m));
});
await page.route(/localhost:80\d\d/, (route) =>
  silent ? undefined : route.continue(),
);
await onboarding(page);
await page.getByRole("tab", { name: "Log in" }).click();
await page.getByLabel("Recovery phrase").fill(words("priya_r"));
await agreeIfAsked(page);
await page.getByRole("button", { name: "Log in", exact: true }).click();
await signedIn(page);

const other = await device({ viewport: { width: 390, height: 844 } });
await phraseSignIn(other, words("dee_m").split(" "));
ensureTestChannel();

/** Pulls the page down; what it looked like meanwhile, and how long the arrow turned. */
async function pull() {
  const from = await pullPoint(page);
  assert.ok(from, "somewhere to pull");
  const watched = await watchPage(page);
  await drag(from, [4, 170]);
  const at = Date.now();
  await busy(page).waitFor({ timeout: 1500 });
  await disc(page).waitFor({ state: "detached", timeout: 25_000 });
  const took = Date.now() - at;
  await page.waitForTimeout(400);
  return { ...(await watched()), took };
}
const stayed = (seen, what) => {
  assert.equal(seen.loading, 0, `${what}: no loading animation`);
  assert.ok(seen.least > 0.7, `${what}: the page stayed (${seen.least})`);
};

// ---- A thread: a comment written after it opened ----
const about = await thread(page, {
  title: `Pull me ${stamp}`,
  text: "What is new?",
  tag: TEST_CHANNEL,
});
// Twice, so that this device has the page kept.
for (let i = 0; i < 2; i++) {
  await page.goto(about);
  await page.locator(".composer-card").first().waitFor(slow);
  await page.waitForTimeout(6000);
}
/** A comment by the other person that isn't on this page yet. */
async function commented(text) {
  await comment(other, about, text, { upvote: false });
  await page.waitForTimeout(2000);
  const there = page.locator(".comment-card", { hasText: text });
  assert.equal(await there.count(), 0, "it doesn't come by itself");
  return there;
}
const first = await commented(`Bread at noon ${stamp}`);
const fresh = await pull();
stayed(fresh, "a thread");
assert.equal(await first.count(), 1, "the pull brought the comment");
assert.equal(fresh.texts.length, 2, `in one go:\n${fresh.texts.join("\n")}`);
log(`a thread: the new comment came in one go (${fresh.took} ms)`);

// ---- No answer: the page stays, and the next pull works again ----
const second = await commented(`Soup at one ${stamp}`);
silent = true;
const lost = await pull();
stayed(lost, "without an answer");
assert.equal(lost.texts.length, 1, "without an answer nothing changes");
assert.ok(lost.took < 23_000, `the arrow goes (${lost.took} ms)`);
assert.equal(await second.count(), 0);
log(`no answer: the arrow went after ${lost.took} ms and the page stayed`);
silent = false;
stayed(await pull(), "after that");
assert.equal(await second.count(), 1, "the next pull brought it");
log("back in touch: the next pull brought what was missed");

// ---- The feed: a thread by somebody else ----
const index = page.waitForRequest(/\/index\/projects/, slow);
await page.goto(BASE);
await page.locator(".surface").first().waitFor(slow);
await page.waitForTimeout(6000);
const title = `Plums to share ${stamp}`;
await thread(other, { title, text: "Two buckets.", tag: TEST_CHANNEL });
const listed = async () =>
  (await (await fetch((await index).url())).text()).includes(title);
for (let i = 0; i < 40 && !(await listed()); i++) await page.waitForTimeout(1000);
const card = page.locator(".main-content").getByText(title);
assert.equal(await card.count(), 0, "it doesn't come by itself");
stayed(await pull(), "the feed");
assert.ok(await card.count(), "the pull brought the thread");
log("the feed: the new thread came");

// ---- Notifications: the comments above ----
await page.goto(`${BASE}/notifications`);
await page.waitForTimeout(6000);
await comment(other, about, `Tea at two ${stamp}`, { upvote: false });
await page.waitForTimeout(3000);
const said = page.locator(".main-content").getByText(`Tea at two ${stamp}`);
const before = await said.count();
stayed(await pull(), "notifications");
log(`notifications: pulled (${before} before, ${await said.count()} after)`);

assert.deepEqual(errors, [], "no page errors");
log("a pull brings what is new");
await browser.close();
