/**
 * Links that leave the app, in the desktop and phone apps. Holochain's Tauri plugin keeps the
 * app's window on its own pages: it refuses every other address and every `target="_blank"`, so
 * there each such link did nothing (owner, 29 Dec 2026: Google Maps). They are handed to the
 * system instead, through Tauri's opener plugin. A browser opens them by itself.
 */

interface TauriWindow {
  __TAURI_INTERNALS__?: {
    invoke<T>(command: string, args?: Record<string, unknown>): Promise<T>;
  };
}

/** The same list as native/capabilities/default.json. */
const SCHEMES = ['https:', 'http:', 'mailto:', 'tel:', 'geo:'];

const internals = (): TauriWindow['__TAURI_INTERNALS__'] =>
  (window as TauriWindow).__TAURI_INTERNALS__;

/** Hand `url` to the person's browser or to the app made for it. False when nothing opened. */
export async function openOutside(url: string): Promise<boolean> {
  try {
    await internals()?.invoke('plugin:opener|open_url', { url });
    return !!internals();
  } catch (e) {
    console.warn('no app opened', url, e);
    return false;
  }
}

/** The address a click leaves the app for, or null when the app should open it itself. */
function leaving(event: MouseEvent): HTMLAnchorElement | null {
  if (event.defaultPrevented || event.button !== 0) return null;
  const link = event
    .composedPath()
    .find((node): node is HTMLAnchorElement => node instanceof HTMLAnchorElement);
  if (!link?.href || link.hasAttribute('download')) return null;
  const url = new URL(link.href);
  return SCHEMES.includes(url.protocol) && url.origin !== location.origin ? link : null;
}

/** Only inside the apps: every link to somewhere else opens outside. When nothing on the device
 * opens it (a `geo:` link without a map app), the link's `data-instead` is tried. */
export function openLinksOutside(): (() => void) | undefined {
  if (!internals()) return;
  const click = (event: MouseEvent): void => {
    const link = leaving(event);
    if (!link) return;
    event.preventDefault();
    const { href } = link;
    const { instead } = link.dataset;
    void openOutside(href).then((opened) => {
      if (!opened && instead) void openOutside(instead);
    });
  };
  window.addEventListener('click', click);
  return () => window.removeEventListener('click', click);
}
