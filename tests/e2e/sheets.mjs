// Every sheet, dialog, wizard and form, opened with sample data (tests/sheets), in every state that
// changes its buttons: the × at the top and never beside other buttons, at most two buttons in a
// row, a gap between them, Back first, red only for what ends something (ADR 0192). Needs no
// network and no seed node.
//   node tests/e2e/sheets.mjs                       the rules, at 360, 390 and 1440 px, ten languages
//   SHOTS=<folder> node tests/e2e/sheets.mjs        and a picture of each, light and dark
//   SHOTS=<folder> VIEWS=390-light node tests/e2e/sheets.mjs   what docs/mockups/buttons-check holds
//   SHEETS=board,plan-sheet node tests/e2e/sheets.mjs   only these
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { chromium } from 'playwright';

import { config, ui, vite } from '../sheets/config.mjs';
import { contactSheet } from '../sheets/contact.mjs';
import { missing } from '../sheets/covered.mjs';
import { list } from '../sheets/list.mjs';
import { serve, walk } from '../sheets/run.mjs';

const out = process.env.SHOTS;
const only = process.env.SHEETS?.split(',');
const phone = { width: 360, height: 740 };
const VIEWS = [
  { name: '360-light', ...phone, theme: 'light' },
  { name: '390-light', width: 390, height: 844, theme: 'light' },
  { name: '390-dark', width: 390, height: 844, theme: 'dark' },
  { name: '1440-light', width: 1440, height: 900, theme: 'light' },
  { name: '1440-dark', width: 1440, height: 900, theme: 'dark' },
  ...['ru', 'es', 'zh', 'fr', 'hi', 'pt', 'id', 'bn', 'ar'].map((lang) => ({ name: `360-${lang}`, ...phone, theme: 'light', lang })),
].filter((v) => !process.env.VIEWS || process.env.VIEWS.split(',').includes(v.name));

execFileSync('npx', ['svelte-kit', 'sync'], { cwd: ui, stdio: 'ignore' });
const folder = mkdtempSync(join(tmpdir(), 'sheets-'));
const { build } = await vite();
await build(await config(folder));
const { url, stop } = await serve(folder);
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});

let count = 0;
let forgotten = [];
const wrong = [];
async function look(view) {
  const pictures = [];
  if (out) mkdirSync(join(out, view.name), { recursive: true });
  // French has the longest words and Arabic runs the other way; the rest are only measured.
  const drawn = !view.lang || ['fr', 'ar'].includes(view.lang);
  const shoot = out && drawn ? async (sheet, page) => {
    const path = join(out, view.name, `${sheet.id}--${sheet.state.replace(/\W+/g, '-')}.jpg`);
    await page.screenshot({ path, type: 'jpeg', quality: 80 });
    pictures.push({ path, name: sheet.name, state: sheet.state });
  } : undefined;
  const { problems, seen, sheets } = await walk(browser, url, view, { shoot, only });
  count = Math.max(count, seen.length);
  forgotten = missing(join(ui, 'src/lib'), sheets);
  wrong.push(...problems.map((p) => `${view.name}: ${p}`));
  // The light phone pictures large enough to read; the rest smaller, a computer's without its edges.
  const layout = view.width > 1000
    ? { size: 24, columns: 6, width: 300, middle: true }
    : view.name === '390-light' ? { size: 18, columns: 6, width: 195 } : { size: 30, columns: 10, width: 135 };
  const pages = [];
  for (let i = 0; i < pictures.length; i += layout.size) {
    pages.push(`${view.name}-${String(i / layout.size).padStart(2, '0')}.jpg`);
    await contactSheet(browser, pictures.slice(i, i + layout.size), join(out, pages.at(-1)), layout);
  }
  if (out && view.name === '390-light' && !only) writeFileSync(join(out, 'README.md'), list(sheets, pages));
}
// Four at a time: one browser, a page for each view.
const waiting = [...VIEWS];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let view = waiting.shift(); view; view = waiting.shift()) await look(view);
}));
await browser.close();
stop();
rmSync(folder, { recursive: true });
assert.deepEqual(forgotten, [], 'every sheet is in the gallery');
assert.deepEqual(wrong, [], `${wrong.length} buttons break the rules`);
console.log(`✓ ${count} pictures of sheets keep the button rules, in ${VIEWS.length} views`);
process.exit(0);
