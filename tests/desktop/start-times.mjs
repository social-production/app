// Where the time goes when the desktop app starts (temporary).
//   node tests/desktop/start-times.mjs <app> <starts>   SIGNUP=1 makes the account first
import { log, start } from './lib.mjs';
const [app, n = '3', keep = '14'] = process.argv.slice(2);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const PROBE = `return { now: performance.now(), shell: document.querySelector('.shell')?.dataset.signedIn, gate: !!document.querySelector('.page-gate.closed'),
  text: (document.querySelector('.main-content') ?? document.body)?.innerText.replace(/\\b\\d+ ?[smhd]\\b/g, '').length }`;
async function watch(d, at, what) {
  const rows = [];
  let last = '', signed, whole;
  while (Date.now() - at < 150_000) {
    const p = await d.js(PROBE).catch((e) => ({ err: String(e).slice(0, 80) }));
    const s = JSON.stringify([p.shell, p.gate ? 'gate' : 'open', p.text, p.err]);
    if (s !== last) { whole = Date.now(); rows.push(`  ${((whole - at) / 1000).toFixed(2)} ${s} page ${Math.round(p.now)} ms old`); last = s; }
    if (p.shell === 'true' && !signed) signed = Date.now();
    if (signed && Date.now() - whole > Number(keep) * 1000 && !p.gate) break;
    await wait(100);
  }
  log(`RESULT ${what}: signed in ${((signed - at) / 1000).toFixed(1)} s, last change ${((whole - at) / 1000).toFixed(1)} s`);
  console.log(rows.join('\n'));
}
if (process.env.SIGNUP) {
  const d = await start(app);
  await d.signedIn('false'); await d.goto('/onboarding'); await d.click('Sign up');
  await d.fill('Username', `time${Date.now().toString(36).slice(-6)}`); await d.click('Next');
  const words = await d.until('the phrase', `const w = [...document.querySelectorAll('ol.grid li')].map((li) => li.innerText.split(/\\s+/).pop()); return w.length === 24 ? w : null;`);
  await d.click("I've written them down");
  const asked = await d.until('the words asked', `const n = [...document.querySelectorAll('.field-label')].map((l) => Number(l.innerText.match(/Word #(\\d+)/)?.[1])).filter(Boolean); return n.length ? n : null`);
  for (const w of asked) await d.fill(`Word #${w}`, words[w - 1]);
  await d.click('Next'); await d.click('I am 18 or older', 'label'); await d.click('I agree to the community agreement', 'label');
  const at = Date.now();
  await d.click('Create account');
  await watch(d, at, 'signing up');
  await wait(Number(process.env.STAY ?? 60) * 1000);
  await d.close(); await wait(8000);
}
for (let i = 0; i < Number(n); i++) {
  const at = Date.now();
  log('--- start', i);
  const d = await start(app);
  log(`window after ${((Date.now() - at) / 1000).toFixed(1)} s`);
  await watch(d, at, `start ${i}${process.env.LABEL ?? ''}`);
  await d.close(); await wait(8000);
}
process.exit(0);
