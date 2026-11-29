// The desktop's own feed index (SEEDLESS B2, ADR 0123): drives the real Tauri app through
// tauri-driver, signed out (guest), and waits until the device answers `feed_index` from its
// own copy of the commons; then checks every route and that the Global feed shows the
// device's items. Run it with no gateway reachable to prove the feed needs none.
//
//   tauri-driver &   # then
//   node tests/desktop/feed.mjs target/release/social-production [screenshot.png]
//
// SP_STORAGE=light: expect the device to refuse (`index_off`) instead.
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

const APP = resolve(process.argv[2] ?? "target/release/social-production");
const SHOT = process.argv[3];
const DRIVER = process.env.WEBDRIVER_URL ?? "http://127.0.0.1:4444";
const WAIT_MS = Number(process.env.FEED_WAIT_MS ?? 15 * 60_000);
const light = process.env.SP_STORAGE === "light";
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

async function wd(method, path, body) {
  const response = await fetch(`${DRIVER}${path}`, {
    method,
    headers: { "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(`${method} ${path}: ${JSON.stringify(json.value ?? json)}`);
  return json.value;
}

const session = await wd("POST", "/session", {
  capabilities: { alwaysMatch: { "tauri:options": { application: APP } } },
});
const S = `/session/${session.sessionId}`;
const js = (body, ...args) =>
  wd("POST", `${S}/execute/sync`, { script: body, args });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** The device's answer to `/index/<route>`, or its refusal as `{ refused }`. */
const ask = (route, query = {}) =>
  wd("POST", `${S}/execute/async`, {
    script: `const [route, query, done] = arguments;
      window.__TAURI_INTERNALS__.invoke('feed_index', { route, query })
        .then((v) => done({ ok: v }), (e) => done({ refused: e }));`,
    args: [route, query],
  });

let failed = false;
try {
  const started = Date.now();
  let feed;
  for (;;) {
    feed = await ask("projects", { limit: "20" }).catch((e) => ({
      refused: String(e),
    }));
    if (feed.ok?.items?.length || (light && feed.refused)) break;
    if (Date.now() - started > WAIT_MS)
      throw new Error(`no feed: ${JSON.stringify(feed)}`);
    log("waiting:", JSON.stringify(feed.refused ?? feed.ok).slice(0, 120));
    await sleep(10_000);
  }
  const secs = Math.round((Date.now() - started) / 1000);
  if (light) {
    log(
      `light: the device refuses (${JSON.stringify(feed.refused)}) after ${secs}s`,
    );
    if (feed.refused?.error !== "index_off")
      throw new Error("light mode ran an index");
  } else {
    log(`feed from the device after ${secs}s: ${feed.ok.total} items`);
    const melbourne = { lat: "-37.81", lon: "144.96", radius_km: "50" };
    for (const [route, query] of [
      ["people", { q: "" }],
      ["scopes", {}],
      ["paused", {}],
      ["map-markers", melbourne],
      ["region", melbourne],
    ]) {
      const answer = await ask(route, query);
      if (!answer.ok)
        throw new Error(`${route}: ${JSON.stringify(answer.refused)}`);
      const value = answer.ok;
      const count = Array.isArray(value)
        ? value.length
        : (value.items?.length ?? "?");
      log(`${route}: ${count}`);
    }
    const bad = await ask("region", { lat: "91", lon: "0" });
    log("region lat 91 refused:", JSON.stringify(bad.refused));
    // The page asked before the index was ready; reload, then look for the device's titles.
    await js("location.reload(); return true;");
    const titles = feed.ok.items.map((i) => i.title).filter(Boolean);
    const end = Date.now() + 90_000;
    let shown = [];
    while (Date.now() < end) {
      await sleep(3_000);
      const text = await js('return document.body?.innerText ?? ""').catch(
        () => "",
      );
      shown = titles.filter((t) => text.includes(t));
      if (shown.length) break;
    }
    log(
      `Global feed shows ${shown.length} of the device's ${titles.length} titles`,
    );
    if (!shown.length)
      throw new Error("the Global feed shows none of the device items");
  }
  if (SHOT) {
    writeFileSync(
      SHOT,
      Buffer.from(await wd("GET", `${S}/screenshot`), "base64"),
    );
    log("screenshot:", SHOT);
  }
} catch (e) {
  failed = true;
  console.error(e);
} finally {
  if (process.env.KEEP_OPEN) await sleep(Number(process.env.KEEP_OPEN));
  await wd("DELETE", S).catch(() => {});
}
process.exit(failed ? 1 : 0);
