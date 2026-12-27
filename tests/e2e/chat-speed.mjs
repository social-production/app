// How long sending takes as a direct chat grows. Ann sends Bob MANY messages one after another;
// for each stretch of 20 it prints the middle time from pressing Send until the message is shown
// as sent (which is when the next one can go), and the middle time of each request the chat made
// meanwhile (`sp-trace`, ui/src/lib/holo/trace.ts). It measures and asserts nothing about speed, since
// that depends on the machine: compare two versions on the same one, each on a fresh seed, in
// alternating runs, and look at the load printed with each line.
//   MANY=120 node tests/e2e/chat-speed.mjs http://localhost:4174
import assert from 'node:assert/strict';
import { loadavg } from 'node:os';

import { BASE, browser, device, errors, log, messageFromProfile, signUp } from './lib.mjs';

const MANY = Number(process.env.MANY ?? 120);
const STRETCH = 20;
const phone = { width: 390, height: 844 };
const stamp = Date.now().toString(36).slice(-5);

const [ann, bob] = await Promise.all([device({ viewport: phone }), device({ viewport: phone })]);
await signUp(ann, `ann${stamp}`);
await signUp(bob, `bob${stamp}`);
await bob.goto(`${BASE}/settings`);
const key = bob.locator('#settings-account .key');
await key.waitFor({ timeout: 60_000 });
const annToBob = `${BASE}/profile/${(await key.innerText()).trim()}`;
await bob.context().close(); // Only Ann's own requests are measured.
await ann.goto(annToBob);
await messageFromProfile(ann, `bob${stamp}`, `line 0 of ${stamp}`);
await ann.locator('.chat-message', { hasText: `line 0 of ${stamp}` }).first().waitFor({ timeout: 60_000 });

let calls = [];
ann.on('console', (m) => {
  const [, fn, ms] = /^\[sp-trace\] (\S+) (\d+)$/.exec(m.text()) ?? [];
  if (fn) calls.push([fn, Number(ms)]);
});
await ann.evaluate(() => localStorage.setItem('sp-trace', '1'));
const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

const box = ann.getByRole('textbox', { name: 'Write a message...' });
const send = ann.getByRole('button', { name: 'Send', exact: true });
let took = [];
for (let n = 1; n <= MANY; n++) {
  const body = `line ${n} of ${stamp}`;
  await box.fill(body);
  // Timed in the page: Playwright looks for a button that is still off only every 500 ms.
  took.push(
    await send.evaluate(async (button, text) => {
      const start = performance.now();
      button.click();
      const log = document.querySelector('.chat-log');
      const sent = () => log.textContent.includes(text) && !log.textContent.includes('Sending…');
      do await new Promise(requestAnimationFrame);
      while (!sent());
      return Math.round(performance.now() - start);
    }, body),
  );
  if (n % STRETCH) continue;
  const byFn = new Map();
  for (const [fn, ms] of calls) byFn.set(fn, [...(byFn.get(fn) ?? []), ms]);
  const parts = [...byFn].map(([fn, list]) => `${fn} ${middle(list)}×${list.length}`).sort();
  log(`${n - STRETCH + 1}–${n}: send ${middle(took)} ms (longest ${Math.max(...took)}), load ${loadavg()[0].toFixed(1)} | ${parts.join(', ')}`);
  took = [];
  calls = [];
}

assert.deepEqual(errors, [], 'no page errors');
log('chat-speed: done');
await browser.close();
