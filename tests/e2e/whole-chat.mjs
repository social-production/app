// A long chat scrolls back to its very first message at phone width (ADR 0171). Ann sends Bob
// 215 messages, more than the 200 the newest page holds. Opened afresh, the chat starts at its
// end; scrolling up brings the rest without moving what is on screen, up to "This is the start
// of the chat.", with every message there once and in order. A reply quoting the first message
// reads back to it when tapped, and a new message still goes to the bottom.
//   node tests/e2e/whole-chat.mjs http://localhost:4174 [screens dir]
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

import { BASE, browser, device, errors, log, messageFromProfile, signUp } from './lib.mjs';

const out = process.argv[3] ?? 'screens';
mkdirSync(out, { recursive: true });
const phone = { width: 390, height: 844 };
const stamp = Date.now().toString(36).slice(-5);
const MANY = 215;
const text = (n) => `line ${n} of ${stamp}`;

const [ann, bob] = await Promise.all([device({ viewport: phone }), device({ viewport: phone })]);
await signUp(ann, `ann${stamp}`);
await signUp(bob, `bob${stamp}`);
await bob.goto(`${BASE}/settings`);
const key = bob.locator('#settings-account .key');
await key.waitFor({ timeout: 60_000 });
await ann.goto(`${BASE}/profile/${(await key.innerText()).trim()}`);
await messageFromProfile(ann, `bob${stamp}`, text(0));
// Not the reply that quotes it.
const bubble = (n) => ann.locator('.chat-message:not(:has(.reply-quote))', { hasText: new RegExp(`${text(n)}(?!\\d)`) });
await bubble(0).first().waitFor({ timeout: 60_000 });
const box = ann.getByRole('textbox', { name: 'Write a message...' });
const send = ann.getByRole('button', { name: 'Send', exact: true });
for (let n = 1; n < MANY; n++) {
  await box.fill(text(n));
  await send.click();
  await ann.waitForFunction((el) => el.value === '', await box.elementHandle(), { timeout: 60_000 });
  if (n % 50 === 0) log(`${n} sent`);
}
await bubble(MANY - 1).first().waitFor({ timeout: 60_000 });
await ann.waitForTimeout(3000);
log(`${MANY} messages sent`);

await ann.reload();
await bubble(MANY - 1).first().waitFor({ timeout: 120_000 });
await ann.waitForTimeout(3000);
const shown = () =>
  ann.evaluate((s) => {
    const found = [...document.querySelectorAll('.chat-message:not(:has(.reply-quote))')].map((m) =>
      Number(new RegExp(`line (\\d+) of ${s}`).exec(m.textContent)?.[1]),
    );
    return found;
  }, stamp);
const first = await shown();
assert.ok(first.length <= 200 && first[0] >= MANY - 200, `opens on the newest page (${first[0]})`);
const scroller = ann.locator('.chat-log');
const near = () => scroller.evaluate((l) => l.scrollHeight - l.scrollTop - l.clientHeight);
assert.ok((await near()) < 50, 'opens at the end');
log(`opened on ${first.length} messages, from line ${first[0]}`);

// Scroll up as a thumb does, watching that a message on screen never jumps as pages arrive.
const start = ann.getByText('This is the start of the chat.');
await scroller.hover();
let jumped = 0;
for (let i = 0; i < 400 && !(await start.isVisible().catch(() => false)); i++) {
  await ann.mouse.wheel(0, -400);
  await ann.waitForTimeout(60);
  const moved = await scroller.evaluate(async (l) => {
    const top = l.getBoundingClientRect().top;
    const held = [...l.querySelectorAll('.chat-message')].find(
      (m) => m.getBoundingClientRect().top > top + 200,
    );
    const [y, count] = [held?.getBoundingClientRect().top, l.querySelectorAll('.chat-message').length];
    for (let k = 0; k < 10; k++) await new Promise((r) => requestAnimationFrame(r));
    const grew = l.querySelectorAll('.chat-message').length !== count;
    return grew && held ? Math.abs(held.getBoundingClientRect().top - y) : 0;
  });
  jumped = Math.max(jumped, moved);
}
await start.waitFor({ timeout: 60_000 });
await ann.screenshot({ path: `${out}/phone390-chat-start.png` });
const all = await shown();
assert.deepEqual(all, Array.from({ length: MANY }, (_, n) => n), 'every message once, in order');
assert.ok(jumped < 40, `what is on screen stays put (moved ${jumped}px)`);
log('scrolled to the first message; every one is there, in order');

// The 5 s refresh keeps what was read.
await ann.waitForTimeout(12_000);
assert.equal((await shown()).length, MANY, 'a refresh keeps the older messages');
await bubble(0).first().locator('.message-time').click();
await ann.getByRole('menuitem', { name: 'Reply', exact: true }).click();
await box.fill(`answering the first ${stamp}`);
await send.click();
const answer = ann.locator('.chat-message', { hasText: `answering the first ${stamp}` });
await answer.first().waitFor({ timeout: 60_000 });
await ann.waitForTimeout(1500);
assert.ok((await near()) < 50, 'a new message goes to the bottom');

await ann.reload();
await answer.first().waitFor({ timeout: 120_000 });
await ann.waitForTimeout(3000);
assert.ok(!(await shown()).includes(0), 'the first message is not on the newest page');
await answer.first().locator('.reply-quote').click();
await bubble(0).first().waitFor({ timeout: 60_000 });
await ann.waitForTimeout(1500);
assert.ok(await bubble(0).first().isVisible(), 'the quote reads back to the original');
log('a tapped quote reads back to the first message');

assert.deepEqual(errors, [], 'no page errors');
log('all whole-chat checks passed');
await browser.close();
