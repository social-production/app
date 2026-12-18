/**
 * Coming back to the app (owner, 2026-12-17). Opening it fresh starts on the feed and loads it
 * (the old "reopen where you were" from 2026-11-24 is gone: a restart opened your last page, and
 * the feed you went to next could show empty). Coming back to the app you left open, after a
 * minute or more away, reloads the page you're on and keeps your place on it.
 */

import { wakeAccount } from '#lib/services/awake.ts';

/** Away for less than this is a glance at another app: nothing reloads. */
const AWAY_MS = 60_000;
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

/** Call `reload` (which remounts the page) when you come back after a while. Returns the
 * cleanup. */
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
    if (away < AWAY_MS || drafting()) return;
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
