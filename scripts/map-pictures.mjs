// The pictures of the platform map (docs/map/pictures): every place at 390 px, light, with made-up
// people and things only, never the live site. Sheets come from the gallery in tests/sheets and need
// nothing running. Screens come from a local seed node filled with demo content:
//   bash scripts/cloud-seed.sh                  (or scripts/dev-seed.sh; leave it running)
//   VITE_SP_GATEWAYS=http://localhost:8080 npm run build -w ui && (cd ui && npx vite preview --port 4174)
//   node tests/e2e/readme-shots.mjs http://localhost:4174 /tmp/demo     (a project; it may stop at its
//        fourth picture, depending on the day of the week: go on)
//   DEMO_SKIP="service: N,service: B,software,project,links,events,proposals,requests,theory,neighbourhood,posts,messages" \
//        node tests/e2e/demo-economy.mjs http://localhost:4174 /tmp/demo/accounts.json     (a plan and a service)
//   node scripts/map/more-content.mjs http://localhost:4174     (the rest)
// Then:
//   node scripts/map-pictures.mjs               all of them
//   PART=sheets node scripts/map-pictures.mjs   only the sheets (or PART=screens)
//   ONLY=project.history,map.pin node scripts/map-pictures.mjs   only these
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { chromium } from 'playwright';

import { load, mapDir } from './map/data.mjs';
import { screenPictures } from './map/screen-pictures.mjs';
import { sheetPictures } from './map/sheet-pictures.mjs';
import { encoder } from './map/webp.mjs';

const only = process.env.ONLY?.split(',');
const part = process.env.PART;
const folder = join(mapDir, 'pictures');
mkdirSync(folder, { recursive: true });

const wanted = load().items.filter((i) => i.picture && (!only || only.includes(i.id)));
const browser = await chromium.launch({
  // A made-up microphone, so a call can ring.
  args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
});
const encode = await encoder(browser);
let count = 0;
let size = 0;
async function save(item, png) {
  const path = join(folder, `${item.id}.webp`);
  writeFileSync(path, await encode(png));
  count += 1;
  size += statSync(path).size;
}
const missed = [];
if (part !== 'screens') missed.push(...(await sheetPictures(browser, wanted.filter((i) => i.sheet), save)));
if (part !== 'sheets') missed.push(...(await screenPictures(browser, wanted.filter((i) => !i.sheet), save)));
await browser.close();
console.log(`${count} pictures, ${Math.round(size / 1024)} KB, ${Math.round(size / 1024 / Math.max(count, 1))} KB each`);
for (const text of missed) console.error(`✗ no picture of ${text}`);
process.exit(missed.length ? 1 : 0);
