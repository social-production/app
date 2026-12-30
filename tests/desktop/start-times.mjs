// Where the time goes when the desktop app starts (temporary).
//   node tests/desktop/start-times.mjs <app> <starts>   SIGNUP=1 makes the account first
import { execSync } from 'node:child_process';
import { log, start } from './lib.mjs';
const [app, n = '3', keep = '14'] = process.argv.slice(2);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const PROBE = `localStorage.setItem('sp-trace', '1'); const m = document.querySelector('.main-content') ?? document.body;
  const lines = m?.innerText.replace(/\\b\\d+ ?[smhd]\\b/g, '').split('\\n').map((l) => l.trim()).filter(Boolean) ?? [];
  return { now: performance.now(), shell: document.querySelector('.shell')?.dataset.signedIn, gate: !!document.querySelector('.page-gate.closed') || !!document.querySelector('#boot-splash'), lines,
    seen: [...document.querySelectorAll('.main-content a, .main-content p, .main-content span, .main-content small, .main-content strong')].filter((e) => { const b = e.getBoundingClientRect(); return b.top < innerHeight && b.bottom > 0 }).map((e) => e.innerText?.replace(/\\b\\d+ ?[smhd]\\b/g, '').trim()).filter(Boolean) }`;
const TRACE = `return (window.spTrace ?? []).map((t) => [Math.round(t.from), t.to ? Math.round(t.to - t.from) : null, t.what])`;
async function watch(d, at, what, from0 = 0) {
  const rows = [];
  let last = '', signed, whole, before = [], shown;
  while (Date.now() - at < 150_000) {
    const p = await d.js(PROBE).catch((e) => ({ err: String(e).slice(0, 80), lines: [], seen: [] }));
    const s = JSON.stringify([p.shell, p.gate, p.lines, p.err]);
    if (s !== last) {
      whole = Date.now(); last = s;
      if (!p.gate && !shown && (at === from0 || p.shell === 'true') && p.lines.length > 5) { shown = whole; if (process.env.LINES) console.log(p.lines.join(' | ')); }
      const came = p.lines.filter((l) => !before.includes(l)), went = before.filter((l) => !p.lines.includes(l));
      const small = came.length + went.length < 12;
      rows.push(`  ${((whole - at) / 1000).toFixed(2)} in ${p.shell} ${p.gate ? 'gate' : 'open'} ${p.lines.length} lines, page ${Math.round(p.now)} ms old ${p.err ?? ''}` + (small ? ` CAME ${came.map((l) => (p.seen.includes(l) ? '*' : '') + l.slice(0, 60)).join(' | ')} WENT ${went.map((l) => l.slice(0, 60)).join(' | ')}` : ''));
      before = p.lines;
    }
    if (p.shell === 'true' && !signed) signed = Date.now();
    if (signed && Date.now() - whole > Number(keep) * 1000 && !p.gate) break;
    await wait(100);
  }
  const secs = (t) => (t ? ((t - at) / 1000).toFixed(1) : '?');
  log(`RESULT ${what}: signed in ${secs(signed)} s, page shows ${secs(shown)} s, last change ${secs(whole)} s`);
  console.log(rows.join('\n'));
  const from = await d.js('return window.__from ?? 0');
  for (const t of (await d.js(TRACE)).filter((t) => t[0] >= from && t[0] < from + 40_000).map((t) => [t[0] - Math.round(from), t[1], t[2]])) console.log('   ~', JSON.stringify(t));
}
/** Opens three projects from the feed. */
async function projects(d) {
  const paths = await d.js(`return [...new Set([...document.querySelectorAll('.main-content a[href*="/projects/"]')].map((a) => new URL(a.href).pathname).filter((p) => p.split('/').length === 3))].slice(0, 3)`);
  for (const path of paths) {
    await d.js(`const go = (h) => { const a = document.createElement('a'); a.href = h; document.body.append(a); a.click(); a.remove(); };
      window.__o = { from: performance.now(), shown: 0, last: 0 }; let was = null;
      clearInterval(window.__t); window.__t = setInterval(() => { const text = location.pathname + document.querySelector('.main-content')?.innerText.replace(/\\b\\d+ ?[smhd]\\b/g, '');
        const open = !document.querySelector('.page-gate.closed') && location.pathname === arguments[0];
        if (open && !__o.shown) __o.shown = performance.now() - __o.from;
        if (text !== was) { was = text; __o.last = performance.now() - __o.from; } }, 25); go(arguments[0]);`, path);
    await wait(12_000);
    const o = await d.js('return window.__o');
    log(`RESULT project: shows after ${Math.round(o.shown)} ms, last change ${Math.round(o.last)} ms`);
    await d.js('history.back()'); await wait(3000);
  }
}
if (process.env.SIGNUP) {
  const d = await start(app);
  await d.signedIn('false'); await d.goto('/onboarding'); await d.click('Sign up');
  await d.fill('Username', `time${Date.now().toString(36).slice(-6)}`); await d.click('Next');
  const words = await d.until('the phrase', `const w = [...document.querySelectorAll('ol.grid li')].map((li) => li.innerText.split(/\\s+/).pop()); return w.length === 24 ? w : null;`);
  await wait(Number(process.env.WORDS_S ?? 0) * 1000); // a person writes down 24 words
  await d.click("I've written them down");
  const asked = await d.until('the words asked', `const n = [...document.querySelectorAll('.field-label')].map((l) => Number(l.innerText.match(/Word #(\\d+)/)?.[1])).filter(Boolean); return n.length ? n : null`);
  for (const w of asked) await d.fill(`Word #${w}`, words[w - 1]);
  await d.click('Next'); await d.click('I am 18 or older', 'label'); await d.click('I agree to the community agreement', 'label');
  const at = Date.now();
  await d.js(`localStorage.setItem('sp-trace', '1'); window.__from = performance.now()`);
  await d.click('Create account');
  await watch(d, at, 'signing up');
  const memory = () => execSync(`for p in $(pgrep -f '^[^ ]*social-production$'); do grep -hE 'VmHWM|VmRSS' /proc/$p/status; done | tr -s '\\n\\t ' ' '`).toString();
  log('RESULT memory at the first feed:', memory());
  await wait(Number(process.env.STAY ?? 60) * 1000);
  log('RESULT memory after', process.env.STAY, 's more:', memory());
  await d.close(); await wait(8000);
}
for (let i = 0; i < Number(n); i++) {
  const at = Date.now();
  log('--- start', i);
  const d = await start(app);
  log(`window after ${((Date.now() - at) / 1000).toFixed(1)} s`);
  await watch(d, at, `start ${i}${process.env.LABEL ?? ''}`, at);
  if (i === Number(n) - 1) await projects(d);
  await d.close(); await wait(8000);
}
process.exit(0);
