import { untrack } from 'svelte';

import { scrolled } from '#lib/stores/pageScroll.ts';

/** Pages that read as a feed: home, the platform, profiles, channels and communities. */
export function isFeedSurface(path: string): boolean {
  return (
    ['/', '/platform', '/profile'].includes(path) ||
    /^\/(profile|channels|communities)\/[^/]+$/.test(path)
  );
}

/** Pages whose bars also slide away on scroll, though they aren't feeds (owner, 2026-12-02;
 * settings, assets, notifications and lists added 2026-12-09). Detail pages, chats, the map
 * and the create forms keep them: their own docks sit on the bottom nav. */
const SLIDING = [
  '/about',
  '/network',
  '/settings',
  '/assets',
  '/assets/guide',
  '/notifications',
  '/people',
  '/invites',
  '/feedback',
  '/search',
  '/delete-account',
];

export function slidesBars(path: string): boolean {
  return isFeedSurface(path) || SLIDING.includes(path) || /^\/assets\/bodies\/[^/]+$/.test(path);
}

/** How far (px) you scroll one way before the bars move; small jitters don't flicker them. */
const TRAVEL = 24;
/** Near the top the bars always show. */
const TOP = 60;

/**
 * On a phone feed the top bar and bottom nav slide away while you scroll down and come back
 * as soon as you scroll up, as on other social apps. A route change shows them again. On a
 * computer those bars stay, and only what floats over the page itself goes (About's sections).
 */
export class ScrollChrome {
  hidden = $state(false);

  constructor(route: () => { on: boolean; path: string }) {
    // Made while the shell starts, so the effect lives as long as it does.
    $effect(() => {
      const { on } = route();
      untrack(() => (this.hidden = false));
      if (!on) return;
      // Known from the first scroll on: asking now would make the page lay itself out at once.
      let last: number | null = null;
      let travel = 0;
      let frame = 0;
      const update = (): void => {
        frame = 0;
        const y = scrolled();
        const delta = y - (last ?? y);
        last = y;
        if (y < TOP) {
          travel = 0;
          this.hidden = false;
          return;
        }
        travel = Math.sign(delta) === Math.sign(travel) ? travel + delta : delta;
        if (travel > TRAVEL) this.hidden = true;
        else if (travel < -TRAVEL) this.hidden = false;
      };
      const onScroll = (): void => {
        if (!frame) frame = requestAnimationFrame(update);
      };
      // `scroll` doesn't bubble: capturing also hears the middle column.
      document.addEventListener('scroll', onScroll, { capture: true, passive: true });
      return () => {
        document.removeEventListener('scroll', onScroll, { capture: true });
        cancelAnimationFrame(frame);
      };
    });
  }
}
