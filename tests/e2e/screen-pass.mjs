// The launch screen pass (LAUNCH.md C7): every page at 390px in light and dark, and at 1280px,
// as dev founder one. Detail pages are the first of each kind found in the feed; a project page
// is shot on each of its tabs. Run it after a demo script so pages have something to show.
//   node tests/e2e/screen-pass.mjs http://localhost:4174 <out dir>      (ONLY=phone|desk)
import { mkdirSync, readFileSync } from 'node:fs';

import { BASE, browser, device, errors, log, phraseSignIn } from './lib.mjs';

const out = process.env.E2E_OUT ?? process.argv[3] ?? 'screen-pass';
mkdirSync(out, { recursive: true });
const [founder] = JSON.parse(readFileSync(new URL('./fixtures/dev-founders.json', import.meta.url)));

const PAGES = [
  '/', '/map', '/messages', '/notifications', '/people', '/search', '/platform', '/assets',
  '/assets/guide', '/network', '/about', '/settings', '/profile', '/invites', '/feedback',
  '/link-device', '/delete-account', '/create/post', '/create/thread', '/create/help-request',
  '/create/event', '/create/project', '/create/channel', '/create/community',
];
const KINDS = ['projects', 'events', 'posts', 'threads', 'help-requests', 'channels', 'communities', 'profile', 'assets/bodies', 'feedback'];

/** Waits for skeletons to go, up to a limit, so a shot shows the loaded page. */
async function settle(page) {
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  await page.locator('.skeleton, [aria-busy="true"]').first().waitFor({ state: 'detached', timeout: 15_000 }).catch(() => {});
  await page.waitForTimeout(800);
}

/** The screen in both themes (phone) or light only (desk). */
async function shot(page, size, name, schemes) {
  for (const scheme of schemes) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/${size}-${name}-${scheme}.png`, fullPage: true });
  }
  await page.emulateMedia({ colorScheme: 'light' });
}

const slug = (path) => path.replace(/^\//, '').replace(/[/?=&]/g, '_') || 'home';

/** One href of each detail kind, from the feed and the rails. */
async function detailLinks(page) {
  const hrefs = await page.locator('a[href^="/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  const found = {};
  for (const href of hrefs) {
    for (const kind of KINDS) {
      if (!found[kind] && href.startsWith(`/${kind}/`) && href.split('?')[0].length > kind.length + 2) found[kind] = href.split('#')[0];
    }
  }
  return found;
}

async function pass(size, viewport, schemes) {
  const page = await device({ viewport });
  await phraseSignIn(page, founder.phrase.split(' '));
  for (const path of PAGES) {
    try {
      await page.goto(BASE + path);
      await settle(page);
      await shot(page, size, slug(path), schemes);
      log(`${size} ${path}`);
    } catch (error) {
      log(`MISSED ${size} ${path}: ${String(error).split('\n')[0]}`);
    }
  }
  // The feed holds later cards until a new post's photos arrive (up to 20 s); wait them out.
  await page.goto(BASE + '/');
  await page.locator('main a[href^="/threads/"]').first().waitFor({ timeout: 60_000 }).catch(() => {});
  await settle(page);
  const links = await detailLinks(page);
  for (const extra of ['/profile', '/people', '/assets']) {
    await page.goto(BASE + extra);
    await settle(page);
    for (const [kind, href] of Object.entries(await detailLinks(page))) links[kind] ??= href;
  }
  log(`${size} details found: ${Object.keys(links).join(', ')}`);
  for (const [kind, href] of Object.entries(links)) {
    try {
      await page.goto(BASE + href);
      await settle(page);
      await shot(page, size, `detail-${kind.replace('/', '_')}`, schemes);
      const tabs = page.locator('main [role="tablist"] [role="tab"]');
      const names = (await tabs.allInnerTexts()).map((t) => t.trim().split('\n')[0]).filter(Boolean);
      for (const [i, name] of names.entries()) {
        if (i === 0) continue;
        await tabs.nth(i).click();
        await settle(page);
        await shot(page, size, `detail-${kind.replace('/', '_')}-${name.replace(/\W+/g, '')}`, schemes);
      }
      log(`${size} ${kind} ${href} tabs: ${names.join(' | ')}`);
    } catch (error) {
      log(`MISSED ${size} ${kind}: ${String(error).split('\n')[0]}`);
    }
  }
  await page.context().close();
}

if (process.env.ONLY !== 'desk') await pass('phone', { width: 390, height: 844 }, ['light', 'dark']);
if (process.env.ONLY !== 'phone') await pass('desk', { width: 1280, height: 860 }, ['light']);

log(errors.length ? `page errors:\n${[...new Set(errors)].join('\n')}` : 'no page errors');
await browser.close();
