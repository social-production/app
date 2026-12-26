// Pictures of the sheets, from the gallery the button test uses (tests/sheets): the app's own
// components with made-up people and things, and no network.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { config, ui, vite } from '../../tests/sheets/config.mjs';
import { serve } from '../../tests/sheets/run.mjs';

const STILL = '*, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; caret-color: transparent !important; }';

export async function sheetPictures(browser, items, save) {
  if (!items.length) return [];
  execFileSync('npx', ['svelte-kit', 'sync'], { cwd: ui, stdio: 'ignore' });
  const folder = mkdtempSync(join(tmpdir(), 'map-sheets-'));
  const { build } = await vite();
  await build(await config(folder));
  const { url, stop } = await serve(folder);
  const missed = [];
  const waiting = [...items];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'light', reducedMotion: 'reduce', timezoneId: 'Australia/Melbourne',
      });
      const page = await context.newPage();
      await page.goto(`${url}?theme=light&lang=en`);
      await page.waitForFunction(() => window.ready);
      await page.addStyleTag({ content: STILL });
      for (let item = waiting.shift(); item; item = waiting.shift()) {
        const [id, state] = item.sheet.split(/\/(.*)/s);
        try {
          await page.evaluate(([a, b]) => window.show(a, b), [id, state]);
          await page.waitForTimeout(150);
          await save(item, await page.screenshot());
        } catch (e) {
          missed.push(`${item.id} (${item.sheet}): ${e.message.split('\n')[0]}`);
        }
      }
      await context.close();
    }),
  );
  stop();
  rmSync(folder, { recursive: true });
  return missed;
}
