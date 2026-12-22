import { t } from '#lib/i18n/index.ts';

/** Safety steps on an activity (ADR 0170), as `sp_activity::safety` checks them. */
export const SAFETY_NEEDS = [
  'boots',
  'gloves',
  'hard-hat',
  'eyes',
  'ticket',
  'training',
  'adults',
] as const;
export type SafetyNeed = (typeof SAFETY_NEEDS)[number];

export const TICKET_MAX = 100;
export const OTHER_MAX = 300;

export interface Safety {
  needs: SafetyNeed[];
  /** Which licence or ticket, when `needs` has one. */
  ticket: string;
  /** The organiser's own words. */
  other: string;
}

export const noSafety = (): Safety => ({ needs: [], ticket: '', other: '' });

/** On the organiser's buttons. */
export const NEED_LABELS: Record<SafetyNeed, string> = {
  boots: t('Safety boots'),
  gloves: t('Gloves'),
  'hard-hat': t('Hard hat'),
  eyes: t('Eye protection'),
  ticket: t('Licence or ticket'),
  training: t('Training first'),
  adults: t('Adults only'),
};

const YOU_NEED: Record<Exclude<SafetyNeed, 'ticket'>, string> = {
  boots: t('Safety boots'),
  gloves: t('Gloves'),
  'hard-hat': t('A hard hat'),
  eyes: t('Eye protection'),
  training: t('To do the training before you start'),
  adults: t('To be an adult'),
};

/** Enough is filled in to save. */
export const safetyReady = (s: Safety): boolean =>
  (s.needs.length > 0 || !!s.other.trim()) && (!s.needs.includes('ticket') || !!s.ticket.trim());

/** One line on the activity: "Safety boots, Hard hat, White card". */
export function safetyLine(s: Safety): string {
  const picked = SAFETY_NEEDS.filter((n) => s.needs.includes(n));
  return [...picked.map((n) => (n === 'ticket' ? s.ticket : NEED_LABELS[n])), s.other]
    .filter(Boolean)
    .join(', ');
}

/** The joining popup's list. */
export function safetyList(s: Safety): string[] {
  const picked = SAFETY_NEEDS.filter((n) => s.needs.includes(n));
  return [
    ...picked.map((n) =>
      n === 'ticket' ? t('{licence}. Bring it with you.', { licence: s.ticket }) : YOU_NEED[n],
    ),
    s.other,
  ].filter(Boolean);
}
