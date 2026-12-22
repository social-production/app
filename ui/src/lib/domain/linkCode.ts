import { t } from '#lib/i18n/index.ts';

/**
 * Device-linking codes (ADR 0145): three words, shown as "FERN · OTTER · LAMP" and held in a
 * QR code as a link to `/link-device?code=fern-otter-lamp`, which any phone camera opens.
 */
export const LINK_SECONDS = 5 * 60;

/** "fern-otter-lamp" as people read it. */
export function spokenCode(code: string): string {
  return code.split('-').join(' · ').toUpperCase();
}

/** Whatever was typed, as the gateway's form: lower case, hyphens between words. */
export function typedCode(text: string): string {
  return text
    .split(/[^a-z]+/i)
    .filter(Boolean)
    .map((w) => w.toLowerCase())
    .join('-');
}

/** Three words typed so far. */
export function codeComplete(text: string): boolean {
  return typedCode(text).split('-').filter(Boolean).length === 3;
}

export function linkPageUrl(origin: string, code: string): string {
  return `${origin}/link-device?code=${encodeURIComponent(code)}`;
}

/** The code inside a scanned link-device path or link, if any. */
export function codeInPath(path: string): string | null {
  const url = new URL(path, 'http://x');
  return url.pathname.endsWith('/link-device') ? url.searchParams.get('code') : null;
}

/** "Firefox on Windows" from a user-agent string, for the approving device to check. */
export function deviceName(ua: string): string {
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /Firefox\//.test(ua)
      ? 'Firefox'
      : /Chrome\//.test(ua)
        ? 'Chrome'
        : /Safari\//.test(ua)
          ? 'Safari'
          : t('A browser');
  const os = /iPhone|iPad/.test(ua)
    ? 'iPhone'
    : /Android/.test(ua)
      ? 'Android'
      : /Windows/.test(ua)
        ? 'Windows'
        : /Mac OS X/.test(ua)
          ? 'Mac'
          : /Linux/.test(ua)
            ? 'Linux'
            : '';
  return os ? t('{browser} on {system}', { browser, system: os }) : browser;
}
