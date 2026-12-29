import { preloadCode } from '$app/navigation';
import type { RouteId } from '$app/types';

/**
 * Opening a project from the feed waited ~0.9 s on live while its page's ~50 code files
 * downloaded, before it asked for any data (speed test, 15 Dec 2026). Once the first screen is
 * up and the browser is idle, fetch the code of the pages people open most, so a tap only waits
 * for data. Code only: no data is read until a page is opened.
 */
const ROUTES: RouteId[] = [
  '/projects/[id]',
  '/events/[id]',
  '/help-requests/[id]',
  '/posts/[id]',
  '/threads/[id]',
  '/channels/[slug]',
  '/profile/[agent]',
  '/messages',
  '/notifications',
  '/map',
];

/** Not sooner: the first screen's own data is still being read and drawn, and this competes. */
const PAGES_AFTER_MS = 4_000;
const MAP_AFTER_MS = 12_000;

export function warmRoutes(): () => void {
  const idle = window.requestIdleCallback ?? ((run: () => void) => window.setTimeout(run, 1500));
  const cancel = window.cancelIdleCallback ?? window.clearTimeout;
  const id = window.setTimeout(() => {
    handle = idle(
      () => void Promise.all(ROUTES.map((route) => preloadCode(route))).catch(() => undefined),
    );
  }, PAGES_AFTER_MS);
  // The map's own code is as large as all of these together, so it comes well after them.
  const later = window.setTimeout(() => {
    handle = idle(() => void import('#lib/maps/adapter.ts').catch(() => undefined));
  }, MAP_AFTER_MS);
  let handle: number | undefined;
  return () => {
    window.clearTimeout(id);
    window.clearTimeout(later);
    if (handle !== undefined) cancel(handle);
  };
}
