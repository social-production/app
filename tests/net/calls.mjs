// Real calls in the real app between two browsers on simulated networks (ADR 0200): which pairs of
// networks give sound, and what lost or late signals do. Each browser runs in its own network
// namespace; internet.py is their routers, the way between them and the STUN servers. The site and
// the seed are reached over unix sockets, so there is no other way for the sound.
// Needs root on Linux, ip (iproute2), socat, python3, a local seed (scripts/cloud-seed.sh) and the
// built UI served (npx vite preview). It signs up two accounts: local seeds only. Not run by CI.
//   node tests/net/calls.mjs . 4174 8080 tests/net/plan.json /tmp/out.json [n]
// `repo` may be another checkout, to try an older version with its own seed; `n` (1 to 9) lets
// several run side by side. The plan's fields: a, b (networks in internet.py), lan, from, rules
// (probe.js), same, hairpin, reload, woken, second, quick, switch, wait, long, name, must (no
// sound ends this with an error).
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
const [, , repoArg, site, seed, planFile, outFile, I = ''] = process.argv;
const plan = JSON.parse(readFileSync(planFile));
const repo = resolve(repoArg);
const here = import.meta.dirname;
const lab = mkdtempSync(`${tmpdir()}/sp-net-`);
const CHROMIUM = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const kids = [];
const run = (c, a, o = {}) => {
  const k = spawn(c, a, { stdio: 'ignore', ...o });
  kids.push(k);
  return k;
};
process.on('exit', () => {
  kids.forEach((k) => k.kill());
  rmSync(lab, { recursive: true, force: true });
});
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
// RELAY=<port>: the node's relay for calls listens there, and tells phones it is at 198.18.0.1:3478
// (CALL_RELAY_ADDRESS). Each device has a link of its own to that address, over which only this goes.
// RELAY_AT=1.2.3.4 moves it: a member's relay (ADR 0209, tests/desktop/passes-calls.mjs) must have an
// address of the open internet, which 198.18.0.1 isn't.
const relayPort = process.env.RELAY;
const relayAt = process.env.RELAY_AT ?? '198.18.0.1';
for (const d of ['deva' + I, 'devb' + I]) {
  spawnSync('ip', ['netns', 'add', d]);
  spawnSync('ip', ['netns', 'exec', d, 'ip', 'link', 'set', 'lo', 'up']);
  // The relay's address exists only in the lab: a cloud session's proxy can't lead there.
  const direct = 'export NO_PROXY="$NO_PROXY,$RELAY_AT" no_proxy="$no_proxy,$RELAY_AT"';
  writeFileSync(
    `${lab}/chrome-${d}`,
    `#!/bin/sh\nRELAY_AT=${relayAt}\n${direct}\nexec ip netns exec ${d} ${CHROMIUM} "$@"\n`,
  );
  chmodSync(`${lab}/chrome-${d}`, 0o755);
}
// HOTSPOT=1: b is on a's own hotspot, and a's page behaves like Android's: it knows only its mobile
// address, and what it sends leaves over mobile. HOTSPOT=doors also gives a the app's doors
// (native/hotspot, built with `cargo build -p hotspot --example door`).
const hotspot = process.env.HOTSPOT ?? '';
const ip = (d, line) => spawnSync('ip', ['netns', 'exec', d + I, ...line.split(' ')]);
if (hotspot) {
  spawnSync('ip', `link add ap0 netns deva${I} type veth peer name wl0 netns devb${I}`.split(' '));
  ip('deva', 'ip addr add 192.168.43.1/24 dev ap0');
  ip('deva', 'ip link set ap0 up');
  ip('devb', 'ip addr add 192.168.43.57/24 dev wl0');
  ip('devb', 'ip link set wl0 up');
  ip('devb', 'ip route add default via 192.168.43.1');
  ip(
    'deva',
    'sysctl -qw net.ipv4.ip_forward=1 net.ipv4.conf.all.rp_filter=0 net.ipv4.conf.default.rp_filter=0',
  );
  writeFileSync(
    `${lab}/nft`,
    `flush ruleset
table ip t {
  chain post { type nat hook postrouting priority 100; oifname "wan0" ip saddr 192.168.43.0/24 masquerade; }
  chain out { type filter hook output priority 0; ip saddr 192.168.43.1 meta skuid 0 meta l4proto udp drop; }
}`,
  );
  ip('deva', `nft -f ${lab}/nft`);
}
mkdirSync(`${lab}/s`);
const sock = (n) => `${lab}/s/${n}${I}.sock`;
for (const [n, port] of [
  ['site', site],
  ['seed', seed],
]) {
  if (existsSync(sock(n))) rmSync(sock(n));
  run('socat', ['-b', '65536', `UNIX-LISTEN:${sock(n)},fork,backlog=200`, `TCP:127.0.0.1:${port}`]);
}
await new Promise((r) => setTimeout(r, 300));
if (relayPort) {
  run('socat', [`UNIX-LISTEN:${sock('relay')},fork`, `TCP:127.0.0.1:${relayPort},nodelay`]);
  for (const d of ['deva' + I, 'devb' + I]) {
    const far = `relay-${d}`;
    spawnSync('ip', ['netns', 'add', far]);
    spawnSync('ip', `link add rl0 netns ${d} type veth peer name rl1 netns ${far}`.split(' '));
    for (const [n, line] of [
      [d, 'link set rl0 up'],
      [far, 'link set rl1 up'],
      [far, `addr add ${relayAt}/32 dev rl1`],
      [far, 'route add default dev rl1'],
      [d, `route replace ${relayAt}/32 dev rl0`],
    ])
      spawnSync('ip', ['netns', 'exec', n, 'ip', ...line.split(' ')]);
    run('ip', [
      ...['netns', 'exec', far, 'socat', 'TCP4-LISTEN:3478,fork,reuseaddr,nodelay'],
      `UNIX-CONNECT:${sock('relay')}`,
    ]);
  }
}
for (const d of ['deva' + I, 'devb' + I])
  for (const [port, n] of [
    [4174, 'site'],
    [8080, 'seed'],
  ])
    run('ip', [
      'netns',
      'exec',
      d,
      'socat',
      `TCP-LISTEN:${port},fork,reuseaddr,bind=127.0.0.1,backlog=200`,
      `UNIX-CONNECT:${sock(n)}`,
    ]);
const net = run('python3', [`${here}/internet.py`, I, ...(hotspot ? ['hotspot'] : [])], {
  stdio: ['pipe', 'pipe', 'inherit'],
});
const lines = createInterface({ input: net.stdout })[Symbol.asyncIterator]();
await lines.next();
const ask = async (o) => {
  net.stdin.write(JSON.stringify(o) + '\n');
  return JSON.parse((await lines.next()).value);
};
process.argv[2] = 'http://localhost:4174';
const libs = {};
for (const d of ['deva', 'devb']) {
  process.env.CHROMIUM_PATH = `${lab}/chrome-${d}${I}`;
  libs[d] = await import(`${repo}/tests/e2e/lib.mjs?${d}`);
}
const BASE = 'http://localhost:4174';
const probe = readFileSync(`${here}/probe.js`, 'utf8');
const stamp = Date.now().toString(36).slice(-4) + (I || '0');
const names = { a: `ann${stamp}`, b: `bob${stamp}` };
const phone = { width: 390, height: 844 };
const doorsFor = (call) =>
  new Promise((done) => {
    const door = `${resolve(import.meta.dirname, '../..')}/target/debug/examples/door`;
    const k = run('ip', ['netns', 'exec', `deva${I}`, 'setpriv', '--reuid=1234', door, call], {
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    k.stdout.once('data', (all) => done(String(all).trim().split('\n')));
  });
async function asAndroid(context) {
  await context.exposeFunction('labDoors', (call) => (hotspot === 'doors' ? doorsFor(call) : []));
  await context.addInitScript(() => (window.__hotspot = true));
}
const make = async (d, lib) => {
  const p = await lib.device({ viewport: phone });
  await p.context().grantPermissions(['microphone']);
  if (d === 'a' && hotspot) await asAndroid(p.context());
  await p.context().addInitScript(probe);
  return p;
};
const a = await make('a', libs.deva),
  b = await make('b', libs.devb);
const words = {};
words.a = await libs.deva.signUp(a, names.a);
words.b = await libs.devb.signUp(b, names.b);
await b.goto(`${BASE}/settings`);
const key = b.locator('#settings-account .key');
await key.waitFor({ timeout: 60000 });
const bKey = (await key.innerText()).trim();
await a.goto(`${BASE}/profile/${bKey}`);
await libs.deva.messageFromProfile(a, names.b, 'hello');
const chat = a.url();
const row = b.locator('.conversation-row', { hasText: names.a }).first();
for (let i = 0; i < 20 && !(await row.count()); i++) {
  await b.goto(`${BASE}/messages`);
  await b.waitForTimeout(4000);
}
await row.click();
await b.getByRole('button', { name: `Call ${names.a}` }).waitFor();
console.log('chat ready', stamp);
const chatB = b.url();
const extra = {};
const results = [];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
for (const s of plan) {
  await ask({ a: s.a, b: s.b, lan: !!s.lan, same: !!s.same, hairpin: !!s.hairpin });
  if (!s.quick) await new Promise((r) => setTimeout(r, 2500));
  const [caller, callee] = s.from === 'b' ? [b, a] : [a, b];
  const calleeName = s.from === 'b' ? names.a : names.b;
  if (s.second && !extra.page) {
    // The callee's account on a second device (a page of its own, same network as the callee).
    extra.page = await make('b2', libs.devb);
    await libs.devb.phraseSignIn(extra.page, words.b);
    await wait(8000);
  }
  if (s.reload)
    for (const p of [a, b]) {
      await p.reload();
    }
  for (const [p, r] of [
    [a, s.rulesA],
    [b, s.rulesB],
  ])
    await p.evaluate((x) => window.__clear(x), r ?? s.rules ?? []);
  let connected = null,
    note = '';
  const t0 = Date.now();
  try {
    const call = caller.getByRole('button', { name: `Call ${calleeName}` });
    let woken = callee;
    if (s.woken) {
      await callee.goto('about:blank');
    }
    await call.click({ timeout: 60000 });
    if (s.woken) {
      await wait(3000);
      await callee.goto(chatB);
    }
    const accept = woken.getByRole('button', { name: 'Accept' });
    await accept.waitFor({ timeout: 40000 });
    await wait(300);
    const t1 = Date.now();
    await accept.click();
    const on = (p) =>
      p
        .locator('.call-screen .call-status', { hasText: /^\d\d:\d\d$|Couldn't connect/ })
        .waitFor({ timeout: 25000 })
        .then(
          () => Date.now() - t1,
          () => null,
        );
    connected = await Promise.all([on(caller), on(callee)]);
    const until = Date.now() + (s.wait ?? 20) * 1000;
    let ra, rb;
    while (Date.now() < until) {
      await wait(1000);
      [ra, rb] = await Promise.all([a, b].map((p) => p.evaluate(() => window.__report())));
      if (ra.energy > 0.001 && rb.energy > 0.001) {
        note = `sound after ${((Date.now() - t1) / 1000).toFixed(0)}s`;
        break;
      }
      if (!s.long && ra.states?.at(-1)?.[2] === 'failed' && rb.states?.at(-1)?.[2] === 'failed') {
        note = 'both failed';
        break;
      }
    }
  } catch (e) {
    note = 'broke: ' + String(e).split('\n')[0].slice(0, 120);
  }
  let after = null;
  if (s.switch && note.startsWith('sound')) {
    // The caller's phone changes to another network in the middle of the call.
    const energy = () =>
      Promise.all([a, b].map((p) => p.evaluate(() => window.__report()).then((r) => r.energy ?? 0)));
    await wait(2000);
    await ask({ a: s.switch, b: s.b });
    await wait(4000);
    const t = Date.now();
    let last = await energy();
    after = 'no sound again in 60s';
    while (Date.now() - t < 60000) {
      await wait(1500);
      const e = await energy();
      if (e.every((x, i) => x > last[i] + 0.05)) {
        after = `sound again ${((Date.now() - t) / 1000 + 4).toFixed(0)}s after changing to ${s.switch}`;
        break;
      }
    }
    note += ', ' + after;
  }
  const [ra, rb] = await Promise.all(
    [a, b].map((p) => p.evaluate(() => window.__report()).catch(() => ({}))),
  );
  const says = await Promise.all(
    [a, b].map((p) =>
      p
        .locator('.call-screen .call-status')
        .innerText({ timeout: 500 })
        .catch(() => ''),
    ),
  );
  const sound = [ra.energy > 0.001, rb.energy > 0.001];
  const stats = await ask({ stats: true });
  results.push({ ...s, sound, after, connected, note, says, A: ra, B: rb, stats });
  console.log(
    `${s.a}${s.lan ? '=lan=' : ' - '}${s.b}${s.name ? ' [' + s.name + ']' : ''}${s.from === 'b' ? ' (b calls)' : ''}: sound ${sound.map((x) => (x ? 'yes' : 'NO')).join('/')} ${note} path ${ra.via ?? '-'} says ${says.join(' | ')}`,
  );
  writeFileSync(outFile, JSON.stringify(results, null, 1));
  for (const p of [a, b])
    await p
      .getByRole('button', { name: /End call|Close|Cancel/ })
      .click({ timeout: 700 })
      .catch(() => {});
  for (const p of [a, b])
    await p
      .locator('.call-screen')
      .waitFor({ state: 'detached', timeout: 12000 })
      .catch(() => {});
}

process.exit(results.some((r) => r.must && !r.sound.every(Boolean)) ? 1 : 0);
