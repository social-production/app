import { readFileSync } from 'node:fs';
import { BASE, browser, device, phraseSignIn } from '../lib.mjs';
const [, , , accounts, ...ids] = process.argv;
const ann = JSON.parse(readFileSync(accounts, 'utf8'))[0];
const words = typeof ann.phrase === 'string' ? ann.phrase.split(' ') : ann.phrase;
const page = await device({ viewport: { width: 390, height: 844 } });
const calls = [];
page.on('console', (m) => {
  const t = m.text();
  const g = /\[sp-trace\] (\S+) (\d+)/.exec(t);
  if (g) calls.push([g[1], +g[2]]);
});
await page.goto(BASE);
await page.evaluate(() => localStorage.setItem('sp-trace', '1'));
await phraseSignIn(page, words);
await page.waitForSelector('.shell[data-signed-in="true"]', { timeout: 120000 });
await page.waitForTimeout(60000);
for (const id of ids) {
  for (const round of [1, 2]) {
    if (round === 2) await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('project-page:')) localStorage.removeItem(k); });
    calls.length = 0;
    await page.goto(`${BASE}/`);
    await page.waitForTimeout(3000);
    const t0 = Date.now();
    await page.goto(`${BASE}/projects/${id}`);
    await page.locator('.project-detail h1, .project-detail .detail-title').first().waitFor({ timeout: 90000 });
    const ms = Date.now() - t0;
    const byFn = {};
    for (const [f, t] of calls) (byFn[f] ??= []).push(t);
    const top = Object.entries(byFn).map(([f, ts]) => `${f} ${ts.length}x max ${Math.max(...ts)}`).slice(0, 8).join(' | ');
    console.log(`${id.slice(0, 12)} round ${round}: title after ${ms} ms; ${top}`);
  }
}
await browser.close();
