// Two people call each other, one in the real Linux app (ADR 0212), one in a browser: the app answers, then
// it calls back while the browser may use nothing but the relay. Sound both ways each time.
//   node tests/desktop/calls.mjs <app> <site>
// Needs tauri-driver, somebody signed in to the app, and PulseAudio. It signs up a test account on the site.
import assert from 'node:assert/strict';

import { loud, soundDevices, talk, wait } from '../../services/call_engine/sound.mjs';
import { log, start } from './lib.mjs';

const [, , appFile, site] = process.argv;
process.argv[2] = site; // The browser tests' site.
const { BASE, browser, device, messageFromProfile, signUp } = await import('../e2e/lib.mjs');
const { statusIs } = await import('../e2e/callLib.mjs');

/** In the browser's page: its connections can be looked at, and told to use only a relay. */
function watchCalls() {
  const Browsers = window.RTCPeerConnection;
  window.peers = [];
  const narrow = (c) => (localStorage.getItem('only-relay') ? { ...c, iceTransportPolicy: 'relay' } : c);
  window.RTCPeerConnection = class extends Browsers {
    constructor(config) {
      super(narrow(config));
      window.peers.push(this);
    }
    setConfiguration(config) {
      super.setConfiguration(narrow(config));
    }
  };
}
/** How loud the browser hears the app over two seconds, and through what. */
async function heard(page) {
  const look = () =>
    page.evaluate(async () => {
      for (const peer of window.peers.filter((p) => p.connectionState === 'connected')) {
        const all = [...(await peer.getStats()).values()];
        const sound = all.find((s) => s.type === 'inbound-rtp');
        if (!sound) continue;
        const pair = all.find((s) => s.type === 'candidate-pair' && s.nominated && s.state === 'succeeded');
        const through = all.find((s) => s.id === pair?.localCandidateId)?.candidateType;
        return [sound.totalAudioEnergy ?? 0, sound.totalSamplesDuration ?? 0, through];
      }
      return [0, 0, 'nothing'];
    });
  const [e0, t0] = await look();
  await wait(2000);
  const [e1, t1, through] = await look();
  return { loud: Math.sqrt(Math.max(e1 - e0, 0) / Math.max(t1 - t0, 0.001)), through };
}
async function bothHear(page, what) {
  const silent = talk();
  try {
    await wait(3000);
    const [speaker, there] = [await loud('speaker.monitor'), await heard(page)];
    log(`${what}: the app plays ${speaker.toFixed(3)}, the browser hears ${there.loud.toFixed(3)} through ${there.through}`);
    assert.ok(speaker > 0.005, 'the app plays the browser’s sound');
    assert.ok(there.loud > 0.01, 'the browser hears the app’s microphone');
    return there.through;
  } finally {
    silent();
  }
}

soundDevices();
const app = await start(appFile);
const status = (what, pattern) =>
  app.until(what, `return new RegExp(arguments[0]).test(document.querySelector('.call-screen .call-status')?.innerText ?? '')`, 90_000, pattern);
const press = (name) =>
  app.until(
    `"${name}"`,
    `const b = [...document.querySelectorAll('button')].find(
       (b) => [b.innerText.trim(), b.getAttribute('aria-label')].includes(arguments[0]) && !b.disabled);
     b?.click(); return !!b;`,
    60_000,
    name,
  );
const RUNNING = '^\\d\\d:\\d\\d$';
try {
  await app.signedIn('true');
  await app.goto('/settings');
  const key = await app.until('its key', `return document.querySelector('#settings-account .key')?.innerText.trim()`);

  const page = await device({ viewport: { width: 390, height: 844 } });
  await page.context().addInitScript(watchCalls);
  const bob = `bob${Date.now().toString(36).slice(-6)}`;
  await signUp(page, bob);
  await page.goto(`${BASE}/profile/${key}`);
  const link = page.getByRole('link', { name: /^Message / });
  await link.waitFor({ timeout: 120_000 });
  const ann = (await link.getAttribute('aria-label') ?? (await link.innerText())).replace(/^Message /, '').trim();
  await messageFromProfile(page, ann, 'Can I call you?');
  // The app's own node learns of the chat through its inbox.
  const open = `const r = [...document.querySelectorAll('.conversation-row')].find((r) => r.innerText.includes(arguments[0]));
    (r?.matches('a, button') ? r : r?.querySelector('a, button'))?.click(); return !!r;`;
  for (let i = 0; ; i++) {
    await app.goto('/messages');
    await app.signedIn('true');
    if (await app.until('the chat', open, 15_000, bob).catch((e) => (i < 12 ? null : Promise.reject(e)))) break;
  }
  log(`${bob} wrote to ${ann}, who sees it in the app`);

  await page.getByRole('button', { name: `Call ${ann}` }).click();
  await status('the app to ring', 'Incoming voice call');
  await press('Accept');
  const accepted = Date.now();
  await status('the call in the app', RUNNING);
  await statusIs(page, /^\d\d:\d\d$/);
  log(`connected ${((Date.now() - accepted) / 1000).toFixed(1)} s after Accept`);
  await bothHear(page, 'the browser called');
  await press('End call');
  await statusIs(page, /^Call ended/);
  await page.locator('.call-screen').waitFor({ state: 'detached', timeout: 15_000 });

  await page.evaluate(() => localStorage.setItem('only-relay', '1'));
  await wait(5000);
  await press(`Call ${bob}`);
  await statusIs(page, 'Incoming voice call');
  await page.getByRole('button', { name: 'Accept' }).click();
  await statusIs(page, /^\d\d:\d\d$/);
  await status('the call in the app', RUNNING);
  assert.equal(await bothHear(page, 'the app called'), 'relay');
  await page.getByRole('button', { name: 'End call' }).click();
  await status('the end in the app', '^Call ended');
  log('linux app calls ok');
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await app.close().catch(() => undefined);
  await browser.close();
}
process.exit();
