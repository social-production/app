import type { Platform } from '#lib/domain/platform.ts';
import { t } from '#lib/i18n/index.ts';

/** The About page's "Get the app" rows (ADR 0115). The files come from two rolling prereleases
 * published from main: `desktop-latest` (desktop.yml) and `android-latest` (phones.yml). */
const RELEASES = 'https://github.com/social-production/app/releases/download';
const RELEASE = `${RELEASES}/desktop-latest`;

export interface AppOption {
  id: Platform;
  name: string;
  note: string;
  /** Another way to get it, for a device that has two. */
  other?: string;
  /** A download link, or none when the app installs from the browser. */
  href?: string;
}

export function appOptions(): AppOption[] {
  return [
    {
      id: 'windows',
      name: t('Windows'),
      note: t('Windows 10 or later.'),
      // The installer: a Start menu entry, an uninstaller and updates. The bare .exe has none.
      href: `${RELEASE}/social-production-windows-setup.exe`,
    },
    {
      id: 'macos',
      name: t('Mac'),
      note: t('Apple silicon (M1 or later).'),
      href: `${RELEASE}/social-production-macos.tar.gz`,
    },
    {
      id: 'linux',
      name: t('Linux'),
      note: t('Needs WebKitGTK 4.1.'),
      href: `${RELEASE}/social-production-linux.tar.gz`,
    },
    {
      id: 'android',
      name: t('Android'),
      note: t(
        'Android 7 or later, on a 64-bit phone (most since 2017). Your phone will ask you to allow the install.',
      ),
      other: t('Or without a download: in Chrome, open the ⋮ menu and tap Install app.'),
      href: `${RELEASES}/android-latest/social-production-android.apk`,
    },
    {
      id: 'ios',
      name: t('iPhone and iPad'),
      note: t('In Safari, tap Share, then Add to Home Screen.'),
    },
  ];
}

export function ownFirst(options: AppOption[], own: Platform | null): AppOption[] {
  const mine = options.filter((o) => o.id === own);
  return [...mine, ...options.filter((o) => o.id !== own)];
}
