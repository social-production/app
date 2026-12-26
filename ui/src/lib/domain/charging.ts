import { t } from '#lib/i18n/index.ts';

import { bytesLabel } from './network.ts';

/** "Help the network while charging" on Android (ADR 0183), as the phone reports it. */
export interface ChargingHelp {
  on: boolean;
  limitGb: number;
  /** On the charger and on a connection that isn't counted. */
  mayHelp: boolean;
  freeBytes: number;
  state: 'helping' | 'full' | 'low' | 'waiting';
  /** Kept for others, measured on the phone. */
  copyBytes: number;
  /** All the rest the app stores: the person's own. */
  ownBytes: number;
}

export const LIMITS_GB = [2, 5, 10, 20] as const;
export const SUGGESTED_GB = 5;

const GB = 1024 ** 3;

/** One line on how it goes, with its look: something to wait for, going well, or paused. */
export interface ChargingLine {
  look: 'wait' | 'go' | 'stop';
  text: string;
}

export function chargingLine(help: ChargingHelp): ChargingLine {
  const limit = t('{n} GB', { n: help.limitGb });
  if (help.state === 'full')
    return { look: 'stop', text: t('Paused: the copy reached {limit}', { limit }) };
  if (help.state === 'low') return { look: 'stop', text: t('Paused: this phone is low on space') };
  if (help.state === 'helping') return { look: 'go', text: t('Helping now') };
  if (help.mayHelp) return { look: 'wait', text: t('Starts soon') };
  return { look: 'wait', text: t('Starts when you charge on Wi‑Fi') };
}

/** Bytes for people; nothing is nothing, not "1 KB". */
export const sizeLabel = (bytes: number): string =>
  bytes > 0 ? bytesLabel(bytes) : t('{n} MB', { n: 0 });

/** "1.2 of 5 GB", or "310 MB of 5 GB". */
export function copyOfLimit(help: ChargingHelp): string {
  if (help.copyBytes >= GB)
    return t('{n} of {limit} GB', { n: (help.copyBytes / GB).toFixed(1), limit: help.limitGb });
  return t('{used} of {limit}', {
    used: sizeLabel(help.copyBytes),
    limit: t('{n} GB', { n: help.limitGb }),
  });
}

/** Whole gigabytes, rounded down, when there are many. */
export const freeLabel = (bytes: number): string =>
  bytes >= 10 * GB ? t('{n} GB', { n: Math.floor(bytes / GB) }) : sizeLabel(bytes);

export const copyShare = (help: ChargingHelp): number =>
  Math.min(100, (help.copyBytes / (help.limitGb * GB)) * 100);
