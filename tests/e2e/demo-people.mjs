// The two people who start the demo content, ready for the scripts that make it (scripts/demo-data.sh).
// On a local seed they are the dev founders. Anywhere else they are ordinary new accounts, whose
// words go to `founders.json` in the given folder and nowhere else.
//
// It refuses while the network has no founders of its own: the first two people who sign up become
// its founders and first moderators (ADR 0135), and that must be the owner's choice, not demo people.
//   node tests/e2e/demo-people.mjs <ui url> <folder>
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const url = process.argv[2] ?? 'http://localhost:4174';
const folder = process.argv[3];
const local = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(url);
const file = join(folder, 'founders.json');

if (local) {
  writeFileSync(file, readFileSync(new URL('./fixtures/dev-founders.json', import.meta.url)));
  process.exit(0);
}

const gateway = process.env.SP_GATEWAY;
if (!gateway) throw new Error('say which server: SP_GATEWAY=https://…');
// `null` in msgpack; the answer names each seat's standing in plain bytes.
const ask = { seed: null, zome: 'identity', fn: 'get_board', payload: [0xc0] };
const answer = await fetch(`${gateway}/public/read`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(ask),
});
if (!answer.ok) throw new Error(`the server didn't show its moderators: ${answer.status}`);
const seats = Buffer.from(await answer.arrayBuffer()).toString('latin1').split('moderator').length - 1;
if (seats < 2) {
  console.error(`This network has ${seats} of its 2 founders. Sign up the two people who should be them first.`);
  process.exit(3);
}

const { browser, device, log, signUp } = await import('./lib.mjs');
const people = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
for (const name of ['demo-ann', 'demo-bob'].slice(people.length)) {
  const words = await signUp(await device(), name);
  people.push({ name, phrase: words.join(' ') });
  // At once: without its words an account can't be used again.
  writeFileSync(file, JSON.stringify(people, null, 2), { mode: 0o600 });
  log(`signed up ${name}`);
}
await browser.close();
process.exit(0);
