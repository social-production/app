// How long pages take in the real desktop app, which answers from its own node (temporary).
//   node tests/desktop/page-times.mjs <app> <label>
import { log, start } from './lib.mjs';

const [app, label] = process.argv.slice(2);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const WATCH = `
  if (window.__w) return;
  const calls = [];
  try {
    const inner = window.__TAURI_INTERNALS__, was = inner.invoke;
    inner.invoke = (cmd, args, o) => {
      const c = { cmd, at: performance.now(), end: null, what: '' };
      try {
        const bytes = args?.request?.payload ?? args?.payload ?? args?.request ?? args;
        const text = bytes instanceof Uint8Array || Array.isArray(bytes)
          ? new TextDecoder().decode(new Uint8Array(bytes)) : JSON.stringify(args) ?? '';
        c.what = (text.match(/[a-z_]{4,}/g) ?? []).slice(0, 40).join(' ').slice(0, 260);
      } catch {}
      calls.push(c);
      const p = was(cmd, args, o);
      p.then(() => (c.end = performance.now()), () => ((c.end = performance.now()), (c.failed = 1)));
      return p;
    };
  } catch (e) { calls.push({ cmd: 'no hook ' + e, at: 0, end: 0 }); }
  window.__w = { calls, seen: [], from: performance.now(), last: null };
  setInterval(() => {
    const m = document.querySelector('.main-content') ?? document.body;
    const text = location.pathname + '|' + m.innerText.replace(/\\b\\d+ ?[smhd]\\b/g, '').trim();
    if (text !== __w.last) { __w.last = text; __w.seen.push([Math.round(performance.now() - __w.from), text.length]); }
  }, 50);`;
const GO = `const a = document.createElement('a'); a.href = arguments[0]; document.body.append(a);
  __w.from = performance.now(); __w.seen = []; __w.last = null; __w.calls.length = 0; a.click(); a.remove();`;

/** The last change to the page's words before 12 quiet seconds, 60 s at most. */
async function whole(d, what, began = Date.now()) {
  let r;
  do {
    await wait(1000);
    r = await d.js(`return { seen: __w.seen, now: performance.now() - __w.from, closed: !!document.querySelector('.page-gate.closed'),
      text: (document.querySelector('.main-content') ?? document.body).innerText.slice(0, 160),
      slow: __w.calls.map((c) => [Math.round(c.at - __w.from), c.end === null ? null : Math.round(c.end - c.at), c.cmd, c.what, c.failed]) }`);
  } while (Date.now() - began < 60_000 && (r.closed || r.now - (r.seen.at(-1)?.[0] ?? 0) < 12_000));
  const sum = r.seen.length > 24 ? [...r.seen.slice(0, 12), '…', ...r.seen.slice(-10)] : r.seen;
  log(`${label} | ${what} | whole after ${((r.seen.at(-1)?.[0] ?? 0) / 1000).toFixed(1)} s | changes ${r.seen.length} ${JSON.stringify(sum)}`);
  log('   says:', JSON.stringify(r.text));
  log(`   ${r.slow.length} calls; slowest:`);
  for (const c of r.slow.sort((a, b) => (b[1] ?? 1e9) - (a[1] ?? 1e9)).slice(0, 7)) log('     ', JSON.stringify(c));
}
async function open(d, path, what) {
  await d.js(GO, path);
  await whole(d, what);
}
const projects = (d) =>
  d.js(`return [...new Set([...document.querySelectorAll('.main-content a[href*="/projects/"], .main-content a[href*="/events/"]')]
    .map((a) => new URL(a.href).pathname).filter((p) => p.split('/').length === 3))]`);

let d = await start(app);
try {
  await d.signedIn('false');
  await d.goto('/onboarding');
  await d.click('Sign up');
  await d.fill('Username', `time${Date.now().toString(36).slice(-6)}`);
  await d.click('Next');
  const words = await d.until('the phrase', `const w = [...document.querySelectorAll('ol.grid li')].map((li) => li.innerText.split(/\\s+/).pop()); return w.length === 24 ? w : null;`);
  await d.click("I've written them down");
  const asked = await d.until('the words asked', `const n = [...document.querySelectorAll('.field-label')].map((l) => Number(l.innerText.match(/Word #(\\d+)/)?.[1])).filter(Boolean); return n.length ? n : null`);
  for (const n of asked) await d.fill(`Word #${n}`, words[n - 1]);
  await d.click('Next');
  await d.click('I am 18 or older', 'label');
  await d.click('I agree to the community agreement', 'label');
  await d.click('Create account');
  await d.until('sign-up', `return document.querySelector('.shell[data-signed-in="true"]')`, 180_000);
  await d.js(WATCH);
  await whole(d, 'feed straight after signing up');
  let found = [];
  for (let i = 0; i < 6 && !found.length; i++) { found = await projects(d); if (!found.length) await wait(5000); }
  log('found', JSON.stringify(found.slice(0, 6)));
  if (!found.length) log(await d.js(`return document.querySelector('.main-content').innerHTML.slice(0, 1500)`));
  for (const p of found.slice(0, 3)) { await open(d, p, `project ${p.slice(-6)}`); }
  await open(d, '/', 'feed again');
  if (found[0]) await open(d, found[0], 'the first project again');
  await open(d, '/notifications', 'notifications');
  await open(d, '/messages', 'messages');
  await open(d, '/profile', 'own profile');
  await open(d, '/feedback', 'feedback');
  await d.close(); await wait(8000);
  log('--- started again');
  const at = Date.now();
  d = await start(app);
  await d.until('signed in', `return document.querySelector('.shell[data-signed-in="true"]')`, 180_000);
  log(`${label} | signed in ${((Date.now() - at) / 1000).toFixed(1)} s after starting`);
  await d.js(WATCH);
  await whole(d, 'feed at the next start');
  if (found[0]) await open(d, found[0], 'the first project at the next start');
  if (found[3]) await open(d, found[3], 'a fourth project');
} catch (e) { console.error(e); process.exitCode = 1; } finally { await d.close().catch(() => 0); }
