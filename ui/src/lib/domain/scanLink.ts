/**
 * What a scanned QR code points at (Profile QR mockup, owner 2026-12-01). The app's own codes
 * hold a page's full link: a profile's (`/profile/<agent>`) or a project's, event's or other
 * space's from its Links tab QR card. Those open in the app; any other link is offered as
 * just a link, and plain text is shown as it is.
 */
export type ScanTarget =
  | { kind: 'profile'; agent: string; path: string }
  | { kind: 'page'; path: string }
  | { kind: 'link'; url: string }
  | { kind: 'text'; text: string };

/** The first path segments of pages a code may open. */
const PAGES = new Set([
  'profile',
  'projects',
  'events',
  'help-requests',
  'threads',
  'posts',
  'channels',
  'communities',
  'platform',
  'invites',
  'link-device',
]);

/** Origins the app runs on besides this one: the desktop app's own and local development. */
const APP_HOST = /^(tauri\.localhost|localhost|127\.0\.0\.1)$/;

function ours(url: URL, here: string, homes: readonly string[]): boolean {
  if (url.origin === here || homes.includes(url.origin)) return true;
  return url.protocol === 'tauri:' || APP_HOST.test(url.hostname);
}

/** `here` is this page's origin; `homes` the app's public sites. */
export function scanTarget(text: string, here: string, homes: readonly string[] = []): ScanTarget {
  const raw = text.trim();
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { kind: 'text', text: raw };
  }
  if (!/^(https?|tauri):$/.test(url.protocol)) return { kind: 'text', text: raw };
  const [first, second] = url.pathname.split('/').filter(Boolean);
  if (!ours(url, here, homes) || !first || !PAGES.has(first))
    return { kind: 'link', url: url.href };
  const path = `${url.pathname}${url.search}${url.hash}`;
  if (first === 'profile' && second) {
    return { kind: 'profile', agent: decodeURIComponent(second), path };
  }
  return { kind: 'page', path };
}
