/**
 * The static opening screen in app.html (owner's fix 3c, 2026-11-17: "I have never seen the
 * breathing loading screen"): it covers the page from the first paint. While the first
 * connection is still being made it stays, and after 8 s says a slow network can take a
 * minute; once the connection settles (connected, signed out or offline) it fades away.
 */
import { dropBootSplash } from '#lib/components/loading/dropBootSplash.ts';
import { t } from '#lib/i18n/index.ts';

/** Pages that read nothing from the network, which the app stores link to: they show at once
 * (ADR 0147), whatever the connection is doing. */
const STATIC_PAGES = ['/delete-account'];

export function settleBootSplash(status: string, path = ''): (() => void) | undefined {
  const splash = document.getElementById('boot-splash');
  if (!splash) return undefined;
  if (status === 'connecting' && !STATIC_PAGES.includes(path)) {
    const timer = setTimeout(() => {
      const note = document.createElement('p');
      note.textContent = t('Still connecting. This can take a minute on a slow network.');
      splash.append(note);
    }, 8000);
    return () => clearTimeout(timer);
  }
  dropBootSplash();
  return undefined;
}
