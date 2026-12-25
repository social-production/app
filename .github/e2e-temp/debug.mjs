// Temporary: when a browser test fails, print what every open page shows and keep a small picture.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
const browsers = [];
const launch = chromium.launch.bind(chromium);
chromium.launch = async (...a) => {
  const b = await launch(...a);
  browsers.push(b);
  return b;
};
const consoleTail = new WeakMap();
const hook = setInterval(() => {
  for (const b of browsers) for (const c of b.contexts()) for (const p of c.pages())
    if (!consoleTail.has(p)) {
      const tail = [];
      consoleTail.set(p, tail);
      p.on('console', (m) => m.type() === 'error' && tail.push(m.text().slice(0, 300)));
      p.on('pageerror', (e) => ((m) => tail.includes(m) || tail.push(m))('PAGEERROR ' + String(e.stack ?? e).slice(0, 600)));
    }
}, 200);
hook.unref();
let dying = false;
async function dump(error) {
  if (dying) return;
  dying = true;
  console.log('FAILED', error?.stack ?? error);
  const dir = process.env.E2E_OUT ?? 'screens';
  mkdirSync(dir, { recursive: true });
  let n = 0;
  for (const b of browsers) for (const c of b.contexts()) for (const p of c.pages()) {
    n += 1;
    console.log(`--- page ${n} ${p.url()} ${new Date().toISOString()}`);
    const body = await p.locator('body').innerText({ timeout: 5000 }).catch(String);
    console.log(body.replace(/\n+/g, '\n').slice(0, 3000));
    console.log('console:', (consoleTail.get(p) ?? []).slice(-15).join('\n'));
    await p.screenshot({ path: `${dir}/FAILED-${n}.jpg`, type: 'jpeg', quality: 50, timeout: 10_000 }).catch(() => {});
  }
  process.exit(1);
}
process.on('uncaughtException', dump);
process.on('unhandledRejection', dump);
process.on('SIGTERM', () => dump(new Error('ran out of time')));
