// Somebody in the real desktop app writes to a person they have never talked to: how long until the
// empty chat, until the first message stands, and until the other person's open Messages list shows it.
//   node tests/desktop/new-chat.mjs <app> <site>
// Needs tauri-driver and somebody signed in to the app. It signs up a test account on the site.
import assert from 'node:assert/strict';

import { log, start } from './lib.mjs';

const [, , appFile, site] = process.argv;
process.argv[2] = site; // The browser tests' site.
const { BASE, browser, device, signUp } = await import('../e2e/lib.mjs');

const app = await start(appFile);
const secs = (from) => ((Date.now() - from) / 1000).toFixed(1);
/** What the app asked its node since the last look (holo/trace.ts), slowest first. */
const asked = async () => {
  const lines = await app.js('const t = window.asked ?? []; window.asked = []; return t;');
  const ms = (line) => Number(line.split(' ').at(-1));
  return lines
    .sort((a, b) => ms(b) - ms(a))
    .slice(0, 14)
    .join(' | ');
};
try {
  await app.signedIn('true');
  await app.js(`localStorage.setItem('sp-trace', '1')`);
  for (const visit of ['first', 'second']) {
    await app.goto('/messages');
    await app.js(`window.asked = []; const w = console.warn;
      console.warn = (...a) => { if (String(a[0]).startsWith('[sp-trace]')) window.asked.push(String(a[0]).slice(11)); w(...a); };`);
    await app.until('New message', `const b = [...document.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === 'New message'); b?.click(); return !!b`);
    const opened = Date.now();
    await app.until('the people', `return document.querySelectorAll('.messages-page button').length > 8`, 120_000);
    log(`round 0, ${visit} visit: New message lists ${await app.js(`return document.querySelectorAll('.messages-page button').length`)} after ${secs(opened)} s:`, await asked());
  }
  for (const round of [1, 2, 3, 4]) {
    const page = await device({ viewport: { width: 390, height: 844 } });
    const bob = `bob${Date.now().toString(36).slice(-6)}`;
    await signUp(page, bob);
    await page.goto(`${BASE}/settings`);
    const key = (await page.locator('#settings-account .key').innerText({ timeout: 60_000 })).trim();
    await page.goto(`${BASE}/messages`);
    await app.js(`localStorage.setItem('sp-trace', '1')`);
    await app.goto(`/profile/${key}`);
    await app.js(`window.asked = []; const w = console.warn;
      console.warn = (...a) => { if (String(a[0]).startsWith('[sp-trace]')) window.asked.push(String(a[0]).slice(11)); w(...a); };`);
    let from = Date.now();
    await app.until(
      'the Message button',
      `return document.querySelector('a[href*="/messages?to="]')`,
      120_000,
    );
    log(`round ${round}: the profile shows after ${secs(from)} s:`, await asked());
    from = Date.now();
    await app.js(`document.querySelector('a[href*="/messages?to="]').click()`);
    await app.until(
      'the empty chat',
      `return document.body.innerText.includes('No messages here yet')`,
      120_000,
    );
    log(`round ${round}: the empty chat opens after ${secs(from)} s:`, await asked());
    await app.fill('Write a message...', 'Hello there');
    await app.js(
      `const s = () => [...document.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === 'Send' || b.innerText.trim() === 'Send'); setTimeout(() => s()?.click(), 200)`,
    );
    from = Date.now();
    const there = page
      .getByText('Hello there')
      .first()
      .waitFor({ timeout: 120_000 })
      .then(
        () => secs(from),
        () => 'never',
      );
    await app.until(
      'the chat',
      `return location.search.includes('conversation=') && /Call /.test([...document.querySelectorAll('button')].map((b) => b.getAttribute('aria-label')).join())`,
      180_000,
    );
    log(`round ${round}: the first message stands after ${secs(from)} s:`, await asked());
    log(`round ${round}: ${bob}'s open list shows it after ${await there} s`);
    assert.notEqual(await there, 'never');
  }
  log('new chat ok');
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await app.close().catch(() => undefined);
  await browser.close();
}
process.exit();
