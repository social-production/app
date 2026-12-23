import { t } from '#lib/i18n/index.ts';

import { deviceName } from './linkCode.ts';

/** One of your devices in Settings › Devices (ADR 0175): an app, or a browser signed in on the
 * website. */
export interface DeviceRow {
  id: string;
  kind: 'app' | 'browser';
  name: string;
  /** Microseconds; null until it has said so. */
  seen: number | null;
  this: boolean;
  /** Devices it was let in through: taking one of those away takes this one too, unless kept. */
  via: string[];
}

/** What a device calls itself in its note, for every language to show in its own words. */
export type DeviceKind = 'website' | 'android' | 'ios' | 'windows' | 'macos' | 'linux' | 'app';

export function kindName(kind: string): string {
  switch (kind) {
    case 'website':
      return t('The website');
    case 'android':
      return t('Android app');
    case 'ios':
      return t('iPhone app');
    case 'windows':
      return t('Windows app');
    case 'macos':
      return t('Mac app');
    case 'linux':
      return t('Linux app');
    default:
      return t('A device');
  }
}

/** What a code tells the approving device: "Windows app", or "Firefox on Windows". */
export function ownName(kind: DeviceKind, userAgent: string): string {
  return kind === 'website' ? deviceName(userAgent) : kindName(kind);
}

interface Networked {
  key: string;
  name: string;
  seen: number | null;
  this: boolean;
  via: string[];
}
interface Browser {
  key: string;
  userAgent: string;
  seen: number;
  this: boolean;
}

/** The list as people see it. In a browser, the website's own device is shown as the browsers
 * signed in there, this one first. */
export function deviceRows(devices: Networked[], browsers: Browser[]): DeviceRow[] {
  const apps = devices
    .filter((d) => !(browsers.length && d.this))
    .map((d) => ({
      id: d.key,
      kind: 'app' as const,
      name: kindName(d.name),
      seen: d.seen,
      this: d.this,
      via: d.via,
    }));
  const pages = browsers.map((b) => ({
    id: b.key,
    kind: 'browser' as const,
    name: b.userAgent ? deviceName(b.userAgent) : t('A browser'),
    seen: b.seen * 1_000_000,
    this: b.this,
    via: [],
  }));
  return [...pages, ...apps].sort(
    (a, b) => Number(b.this) - Number(a.this) || (b.seen ?? 0) - (a.seen ?? 0),
  );
}

const DAY_US = 24 * 3600 * 1_000_000;

/** "Used today": apps say so every few hours, so nothing finer would be true. */
export function lastUsed(row: DeviceRow, nowUs = Date.now() * 1000): string {
  if (row.this) return t('In use now');
  if (row.seen === null) return t('Not opened yet');
  const days = Math.floor((startOfDay(nowUs) - startOfDay(row.seen)) / DAY_US + 0.5);
  if (days <= 0) return t('Used today');
  if (days === 1) return t('Used yesterday');
  return t('Used {n} days ago', { n: days });
}

function startOfDay(us: number): number {
  return new Date(us / 1000).setHours(0, 0, 0, 0) * 1000;
}
