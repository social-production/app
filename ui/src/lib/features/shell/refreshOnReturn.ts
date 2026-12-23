/**
 * Coming back to the app (ADR 0176). After a minute or more away, the page on screen checks for
 * news itself and keeps showing what it had (`stores/returns.ts`). A page that can't is left alone,
 * unless you were away long enough for it to be stale: then it loads again at your place.
 */

import { wakeAccount } from '#lib/services/awake.ts';
import { checkPage } from '#lib/stores/returns.ts';

/** Away for less than this is a glance at another app: nothing to check. */
const AWAY_MS = 60_000;
/** Away for longer than this, a page that can't check for itself loads again. */
const STALE_MS = 30 * 60_000;
/** How long to keep trying to scroll back while the page's content loads. */
const SETTLE_MS = 4000;

/** Unsent words in a field: reloading the page would throw them away. */
function drafting(): boolean {
  return Array.from(
    document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      'textarea, input[type="text"], input[type="search"], input:not([type])',
    ),
  ).some((field) => field.value.trim().length > 0);
}

/** Scroll back once the page is tall enough, until the reader scrolls themselves. */
export function scrollBack(y: number): void {
  if (y <= 0) return;
  const started = Date.now();
  let stopped = false;
  const stop = (): void => {
    stopped = true;
  };
  for (const event of ['wheel', 'touchstart', 'keydown'] as const)
    addEventListener(event, stop, { once: true, passive: true });
  const step = (): void => {
    if (stopped || Date.now() - started > SETTLE_MS) return;
    if (document.documentElement.scrollHeight - innerHeight >= y) {
      scrollTo({ top: y });
      return;
    }
    setTimeout(step, 150);
  };
  step();
}

/** Checks the page when you come back after a while; `reload` remounts one that can't check for
 * itself. Returns the cleanup. */
export function refreshOnReturn(reload: () => void): () => void {
  try {
    localStorage.removeItem('sp.place'); // the old "reopen where you were" kept this
  } catch {
    // Private mode: nothing was kept.
  }
  let hiddenAt: number | null = null;
  const onChange = (): void => {
    if (document.visibilityState === 'hidden') {
      hiddenAt = Date.now();
      return;
    }
    const away = hiddenAt === null ? 0 : Date.now() - hiddenAt;
    hiddenAt = null;
    if (away < AWAY_MS) return;
    if (checkPage() || away < STALE_MS || drafting()) return;
    const y = Math.round(scrollY);
    // The seed may have put this account's app to sleep meanwhile (ADR 0149): wake it first,
    // or the page's first reads would come back empty.
    void wakeAccount().then(() => {
      reload();
      requestAnimationFrame(() => scrollBack(y));
    });
  };
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
}
