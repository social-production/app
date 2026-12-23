import { t } from '#lib/i18n/index.ts';

import type { CallLine } from './chat.ts';

/** web's `callLineText`: "Voice call · 4:12", "Call declined", or "Missed call" to the one
 * called and "No answer" to the caller. */
export function callLineText(line: { own: boolean; call?: CallLine | null }): string {
  if (line.call?.outcome === 'completed') {
    const total = Math.max(0, Math.round(line.call.seconds));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = String(total % 60).padStart(2, '0');
    const length =
      hours > 0
        ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
        : `${minutes}:${seconds}`;
    return `${t('Voice call')} · ${length}`;
  }
  if (line.call?.outcome === 'declined') return t('Call declined');
  return line.own ? t('No answer') : t('Missed call');
}
