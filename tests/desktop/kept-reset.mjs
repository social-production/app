// The desktop app across a network reset that keeps data (ADR 0188): sign up and write with one
// version, then start the next one, whose networks are new, on the same data folder. Two builds,
// `happ/social_production.happ` being the next version's for the second (scripts/kept-seed.sh packs
// one with NEXT=1), and a local seed: `VITE_SP_GATEWAYS` at build time, `SP_BOOTSTRAP_URL` when run.
//   node tests/desktop/kept-reset.mjs before <app> <notes.json>
//   node tests/desktop/kept-reset.mjs after <next app> <notes.json>
import { readFileSync, writeFileSync } from 'node:fs';

import { log, start } from './lib.mjs';

const [phase, app, notes] = process.argv.slice(2);
const page = await start(app);
const { js, until, click, fill, shows, goto } = page;

const keyHere = async () => {
  await goto('/settings');
  return until('the key', `return document.querySelector('#settings-account .key')?.innerText.trim()`);
};

async function before() {
  await page.signedIn('false');
  await goto('/onboarding');
  await click('Sign up');
  const name = `desk${Date.now().toString(36).slice(-6)}`;
  await fill('Username', name);
  await click('Next');
  const words = await until(
    'the phrase',
    `const w = [...document.querySelectorAll('ol.grid li')].map((li) => li.innerText.split(/\\s+/).pop());
     return w.length === 24 ? w : null;`,
  );
  await click("I've written them down");
  const asked = await js(`return [...document.querySelectorAll('.field-label')]
    .map((l) => Number(l.innerText.match(/Word #(\\d+)/)?.[1])).filter(Boolean)`);
  for (const n of asked) await fill(`Word #${n}`, words[n - 1]);
  await click('Next');
  await until('the agreement', `return document.body.innerText.includes('I agree to the community agreement') || null`);
  // The version from before a reset may be older than this tick (27 Dec 2026).
  if (await js(`return document.body.innerText.includes('I am 18 or older')`))
    await click('I am 18 or older', 'label');
  await click('I agree to the community agreement', 'label');
  await click('Create account');
  await page.signedIn('true');
  const title = `Dark mode ${name}`;
  await goto('/feedback');
  await click('Add feedback');
  await fill('Title', title);
  await fill('Description', 'For the evenings.');
  await click('Submit feedback');
  await shows(title);
  writeFileSync(notes, JSON.stringify({ name, title, key: await keyHere() }));
  log(`signed up as ${name} and wrote something`);
}

async function after() {
  const { name, title, key } = JSON.parse(readFileSync(notes, 'utf8'));
  await page.signedIn('true');
  const now = await keyHere();
  if (now !== key) throw new Error(`somebody else: ${now}, was ${key}`);
  log('still signed in, as the same person');
  await goto('/feedback');
  await shows(title, 240_000);
  await goto('/profile');
  await shows(name, 240_000);
  log('and what they wrote is there');
}

try {
  await (phase === 'before' ? before() : after());
  log('PASS');
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await page.close().catch(() => undefined);
}
