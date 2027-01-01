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
  for (const round of [1, 2, 3]) {
    const page = await device({ viewport: { width: 390, height: 844 } });
    const bob = `bob${Date.now().toString(36).slice(-6)}`;
    await signUp(page, bob);
    await page.goto(`${BASE}/settings`);
    const key = (await page.locator('#settings-account .key').innerText({ timeout: 60_000 })).trim();
    await page.evaluate(() => localStorage.setItem('sp-trace', '1'));
    const heard = [];
    page.on('console', (m) => heard.push([Date.now(), m.text().replace('[sp-trace] ', '').slice(0, 160)]));
    await page.goto(`${BASE}/messages`);
    await app.js(`localStorage.setItem('sp-trace', '1')`);
    let from = Date.now();
    for (let tries = 1; ; tries++) {
      await app.goto(`/profile/${key}`);
      await app.js(`window.asked = []; for (const k of ['warn', 'error']) { const w = console[k];
        console[k] = (...a) => { window.asked.push(a.map((x) => x?.message ?? (typeof x === 'object' ? JSON.stringify(x) : String(x))).join(' ').replace('[sp-trace] ', '').slice(0, 300)); w(...a); } }`);
      const shown = await app.until('the Message button', `return document.querySelector('a[href*="/messages?to="]') ? 'yes' : document.body.innerText.includes("didn't go through") ? 'no' : ''`, 120_000);
      if (shown === 'yes') break;
      log(`round ${round}: try ${tries}, ${secs(from)} s: the profile didn't go through:`, (await app.js('return window.asked')).join(' | '));
      if (tries > 12) throw new Error('never');
      await new Promise((r) => setTimeout(r, 2000));
    }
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
    log(`round ${round} what it asked: ` + heard.filter(([at]) => at > from - 3000).map(([at, w]) => `${((at - from) / 1000).toFixed(1)} ${w}`).join(' | '));
    await page.close();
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
