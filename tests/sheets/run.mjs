// Opens the gallery and goes through every sheet and state at one size, theme and language.
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';

import { wrongButtons } from './rules.mjs';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };

/** Serves the built gallery; answers its address and how to stop. */
export async function serve(folder) {
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://x').pathname;
    try {
      const file = readFileSync(join(folder, path === '/' ? 'index.html' : decodeURIComponent(path)));
      res.setHeader('Content-Type', TYPES[extname(path)] ?? (path === '/' ? 'text/html' : 'application/octet-stream'));
      res.end(file);
    } catch {
      res.statusCode = 404;
      res.end();
    }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  return { url: `http://127.0.0.1:${server.address().port}/`, stop: () => server.close() };
}

/** One view of everything. `shoot(name, page)` takes a picture; `only` picks sheets by id. */
export async function walk(browser, url, view, { shoot, only } = {}) {
  const context = await browser.newContext({
    viewport: { width: view.width, height: view.height },
    deviceScaleFactor: view.scale ?? 1,
    colorScheme: view.theme,
    reducedMotion: 'reduce',
    timezoneId: 'Australia/Melbourne',
    permissions: [],
  });
  const page = await context.newPage();
  const problems = [];
  const seen = [];
  let where = '';
  page.on('pageerror', (e) => problems.push(`${where}: ${e.message}`));
  await page.goto(`${url}?theme=${view.theme}&lang=${view.lang ?? 'en'}`);
  await page.waitForFunction(() => window.ready);
  await page.addStyleTag({ content: '*, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; caret-color: transparent !important; }' });
  const sheets = await page.evaluate(() => window.sheets);
  for (const sheet of sheets) {
    if (only && !only.includes(sheet.id)) continue;
    for (const { state, ends } of sheet.states) {
      where = `${sheet.id} (${state})`;
      try {
        await page.evaluate(([id, name]) => window.show(id, name), [sheet.id, state]);
        const wrong = await page.evaluate(wrongButtons, { ends, popup: sheet.popup, root: sheet.root, bar: sheet.bar });
        problems.push(...wrong.map((w) => `${where}: ${w}`));
        seen.push({ ...sheet, state });
        await shoot?.({ ...sheet, state }, page);
      } catch (e) {
        problems.push(`${where}: didn’t open: ${e.message.split('\n')[0]}`);
      }
    }
  }
  await context.close();
  return { problems, seen, sheets };
}
