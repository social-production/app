// A member's computer passes calls on (ADR 0209), with the real desktop app: it offers itself, the
// dev founders vote it in, it is turned on at a public address that somebody outside tested, and
// then a command runs, such as a call between two phones that can't reach each other:
//
//   ip addr add 1.2.3.4/32 dev lo      # "the internet address of this home", here only
//   SP_BOOTSTRAP_URL=http://127.0.0.1:4433 tauri-driver &
//   RELAY=3478 RELAY_AT=1.2.3.4 node tests/desktop/passes-calls.mjs <app> http://localhost:4174 \
//     node tests/net/calls.mjs . 4174 8080 tests/net/plan-relay.json /tmp/out.json
//
// Needs a local seed without a relay of its own (no CALL_RELAY_ADDRESS), the UI served, and an app
// built with that seed's hApp (`$data/dev-happ`, see scripts/dev-seed.sh) and gateway: its founders,
// and so its network, are the tests' own. Not run by CI.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

import { log, start } from './lib.mjs';

const [, , appFile, , ...command] = process.argv;
process.argv[2] = process.argv[3]; // The browser tests' site.
const { BASE, browser, device, phraseSignIn } = await import('../e2e/lib.mjs');
const AT = process.env.RELAY_AT ?? '1.2.3.4';
const PORT = process.env.RELAY ?? '3478';

const app = await start(appFile);
const type = (label, text) =>
  app.until(
    `the "${label}" field`,
    `const [label, text] = arguments;
     const l = [...document.querySelectorAll('label')].find(
       (l) => l.querySelector('b, .field-label')?.innerText.trim() === label);
     const input = l?.querySelector('input');
     if (!input) return false;
     input.value = text;
     input.dispatchEvent(new Event('input', { bubbles: true }));
     return true;`,
    60_000,
    label,
    text,
  );
const card = (title) =>
  `[...document.querySelectorAll('.help-card')].find((c) => c.querySelector('h2')?.innerText === '${title}')`;
const press = (title, button) =>
  app.until(
    `"${button}" on "${title}"`,
    `const b = [...(${card(title)}?.querySelectorAll('button') ?? [])].find((b) => b.innerText.trim() === '${button}');
     b?.click(); return !!b;`,
  );
const says = (title, state, wait = 60_000) =>
  app.until(`"${title}" to say "${state}"`, `return ${card(title)}?.querySelector('.help-pill')?.innerText === '${state}'`, wait);
async function help() {
  await app.goto('/network');
  await app.click('Help', '.segmented button');
}

async function signUp(name) {
  await app.signedIn('false');
  await app.goto('/onboarding');
  await app.click('Sign up');
  await app.fill('Username', name);
  await app.click('Next');
  const words = await app.until(
    'the phrase',
    `const w = [...document.querySelectorAll('ol.grid li')].map((li) => li.innerText.split(/\\s+/).pop());
     return w.length === 24 ? w : null;`,
  );
  await app.click("I've written them down");
  const asked = await app.until(
    'the words asked for',
    `const n = [...document.querySelectorAll('.field-label')]
       .map((l) => Number(l.innerText.match(/Word #(\\d+)/)?.[1])).filter(Boolean);
     return n.length ? n : null;`,
  );
  for (const n of asked) await app.fill(`Word #${n}`, words[n - 1]);
  await app.click('Next');
  await app.click('I am 18 or older', 'label');
  await app.click('I agree to the community agreement', 'label');
  await app.click('Create account');
  await app.signedIn('true');
}

async function vote(relay) {
  const file = new URL('../e2e/fixtures/dev-founders.json', import.meta.url);
  for (const { phrase } of JSON.parse(readFileSync(file))) {
    const page = await device({ viewport: { width: 1280, height: 900 } });
    await phraseSignIn(page, phrase.split(' '));
    const row = page.locator('#push-relays li', { hasText: relay });
    for (let i = 0; i < 20 && !(await row.count()); i++) {
      await page.goto(`${BASE}/network`);
      await page.waitForTimeout(5000);
    }
    log('jobs of a relay that members vote on:', (await row.innerText()).split('\n').slice(0, 4).join(' | '));
    await row.getByRole('button', { name: 'Support' }).click();
    await row.locator('[aria-pressed="true"]', { hasText: 'Support' }).waitFor({ timeout: 60_000 });
    await page.context().close();
  }
}

let failed = false;
try {
  const name = `home${Date.now().toString(36).slice(-5)}`;
  await signUp(name);
  log(`the desktop app signed up as ${name}`);
  await help();
  await says('Pass calls on', 'Off');
  await press('Pass calls on', 'Offer this computer');
  await type('What should we call it?', name);
  await type('Where is it?', 'Testing');
  await app.click('Ask members');
  await says('Pass calls on', 'Members are voting');
  log('offered; the founders vote');
  await vote(name);
  for (let i = 0; i < 30; i++) {
    await help();
    if (await says('Pass calls on', 'Members said yes', 8000).catch(() => false)) break;
  }
  await press('Pass calls on', 'Set it up');
  await app.click('Next');
  await type('Your internet address', AT);
  await type('Port number', PORT);
  await app.click('Test');
  await app.shows('Others can reach this computer.', 60_000);
  await app.click('Turn on');
  await says('Pass calls on', 'On now');
  log(`it passes calls on at ${AT}:${PORT}, without a restart`);
  if (command.length) {
    const ran = spawnSync(command[0], command.slice(1), { stdio: 'inherit' });
    if (ran.status !== 0) throw new Error(`the command ended with ${ran.status ?? ran.signal}`);
  }
  await press('Pass calls on', 'Change');
  await app.click('Turn off');
  await says('Pass calls on', 'Members said yes');
  const taken = await fetch(`http://${AT}:${PORT}/`).then(
    () => true,
    (e) => e.cause?.code !== 'ECONNREFUSED',
  );
  if (taken) throw new Error('turned off, but the port is still open');
  log('turned off: the port is closed. PASS');
} catch (e) {
  failed = true;
  log('FAILED', e.message);
}
await app.close().catch(() => {});
await browser.close();
process.exit(failed ? 1 : 0);
