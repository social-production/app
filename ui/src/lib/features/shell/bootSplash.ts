/**
 * The static opening screen in app.html (owner's fix 3c, 2026-11-17: "I have never seen the
 * breathing loading screen"): it covers the page from the first paint and fades away when the
 * first page is whole (ADR 0205). While the connection is still being made after 8 s, it says a
 * slow network can take a minute.
 */
import { dropBootSplash } from '#lib/components/loading/dropBootSplash.ts';
import { t } from '#lib/i18n/index.ts';

export function settleBootSplash(status: string, closed: boolean): (() => void) | undefined {
  const splash = document.getElementById('boot-splash');
  if (!splash) return undefined;
  if (!closed) return void dropBootSplash();
  if (status !== 'connecting') return undefined;
  const timer = setTimeout(() => {
    const note = document.createElement('p');
    note.textContent = t('Still connecting. This can take a minute on a slow network.');
    splash.append(note);
  }, 8000);
  return () => clearTimeout(timer);
}
