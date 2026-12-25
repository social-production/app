// The platform map: joins docs/map/parts with the code and writes docs/map/map.json (all of it as
// data), docs/map/index.html (the page people look through) and the lists in docs/UX_MAP.md.
//   node scripts/map.mjs           write them
//   node scripts/map.mjs --one-file <path>   the page with its pictures inside, to send or publish
//   node scripts/map.mjs --check   fail when a page or sheet is missing, or a file is out of date (CI)
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { problems } from './map/check.mjs';
import { asJson, counts, load, mapDir, root } from './map/data.mjs';
import { page } from './map/page.mjs';
import { uxSection } from './map/ux.mjs';

const START = '<!-- MAP:START (made by scripts/map.mjs; do not edit by hand) -->';
const END = '<!-- MAP:END -->';

const map = load();
const ux = join(root, 'docs/UX_MAP.md');
const [before, rest] = readFileSync(ux, 'utf8').split(START);
if (!rest?.includes(END)) throw new Error('docs/UX_MAP.md has no MAP markers');
const files = {
  [join(mapDir, 'map.json')]: asJson(map),
  [join(mapDir, 'index.html')]: page(map),
  [ux]: `${before}${START}\n\n${uxSection(map)}\n\n${END}${rest.split(END)[1]}`,
};

const oneFile = process.argv[process.argv.indexOf('--one-file') + 1];
if (process.argv.includes('--one-file')) {
  const inside = (i) => (i.picture ? { ...i, picture: `data:image/webp;base64,${readFileSync(join(mapDir, i.picture)).toString('base64')}` } : i);
  writeFileSync(oneFile, page({ ...map, items: map.items.map(inside) }));
  console.log(`written: ${oneFile}`);
  process.exit(0);
}

const wrong = problems(map);
if (process.argv.includes('--check')) {
  for (const [path, text] of Object.entries(files)) {
    let now = '';
    try {
      now = readFileSync(path, 'utf8');
    } catch {
      // Not made yet.
    }
    if (now !== text) wrong.push(`${path.slice(root.length)} is out of date. Run: node scripts/map.mjs`);
  }
} else {
  for (const [path, text] of Object.entries(files)) writeFileSync(path, text);
}
for (const text of wrong) console.error(`✗ platform map: ${text}`);
const { by, pictures } = counts(map.items);
console.log(`${wrong.length ? '' : '✓ '}platform map: ${map.items.length} places (${Object.entries(by).map(([k, n]) => `${n} ${k}`).join(', ')}), ${pictures} with a picture`);
process.exit(wrong.length ? 1 : 0);
