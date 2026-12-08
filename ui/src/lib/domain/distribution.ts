/**
 * A distribution plan's rule (LAUNCH §6, ADR 0141, mockup approved 2 Dec): how what a project
 * makes reaches people. Members vote on it with the plan; nothing is shared until the project's
 * activity starts (it is made then), so its cut-off and draw are days after that start, and Take
 * part shows the queue or draw from then.
 */

import { locale, t } from '#lib/i18n/index.ts';
import { inZone } from './zone.ts';

export type ShareRule = 'first_come' | 'lottery' | 'equal_shares' | 'commons';

/** project_integrity::Distribution; the cut-off and draw in minutes after the activity starts. */
export interface Distribution {
  rule: ShareRule;
  item: string;
  quantity: number | null;
  closes_after: number | null;
  draw_after: number | null;
  rotation: boolean;
}

export interface ShareForm {
  /** Empty: no rule (software is simply published; free text still says how). */
  rule: ShareRule | '';
  item: string;
  quantity: string;
  /** Days after the activity starts. */
  closes: string;
  draw: string;
  rotation: boolean;
}

export const SHARE_ITEM_MAX = 80;

export const SHARE_RULES: { value: ShareRule; label: string; hint: string }[] = [
  {
    value: 'first_come',
    label: 'First come, first served',
    hint: 'Requests are filled in order until it runs out.',
  },
  {
    value: 'lottery',
    label: 'Lottery',
    hint: 'People enter during a window, then a random draw, anyone can check, picks who gets one.',
  },
  {
    value: 'equal_shares',
    label: 'Equal shares',
    hint: 'Everyone who signals before a cut-off gets an equal share of what is made.',
  },
  {
    value: 'commons',
    label: 'Open commons',
    hint: 'Take what you need, on trust: a library, a pantry, a seed library. Borrowed things come back.',
  },
];

export const SHARE_STEP = {
  id: 'distribution-rule',
  question: t('How is it shared?'),
  helper: t(
    'Members vote on the plan, rule included. It shows on Take part, with the queue or the draw.',
  ),
} as const;

export function emptyShareForm(): ShareForm {
  return { rule: '', item: '', quantity: '', closes: '', draw: '', rotation: true };
}

/** Entries close and the draw happen within a year of the activity starting. */
export const SHARE_DAYS_MAX = 366;

const MINUTES_A_DAY = 1440;

/** Days typed in the form, as the zome's minutes. */
const minutes = (days: string): number | null => {
  const n = Number(days);
  return days.trim() && Number.isInteger(n) && n >= 1 && n <= SHARE_DAYS_MAX
    ? n * MINUTES_A_DAY
    : null;
};

const count = (text: string): number | null => {
  const n = Number(text);
  return Number.isInteger(n) && n >= 1 && n <= 100000 ? n : null;
};

/** Each rule's own fields: what `sp_distribution::check_terms` asks for. */
export function shareReady(f: ShareForm): boolean {
  if (f.rule === '') return true;
  const item = f.item.trim();
  if (!item || item.length > SHARE_ITEM_MAX) return false;
  switch (f.rule) {
    case 'first_come':
      return count(f.quantity) !== null;
    case 'lottery': {
      const closes = minutes(f.closes);
      const draw = minutes(f.draw);
      return count(f.quantity) !== null && closes !== null && draw !== null && closes <= draw;
    }
    case 'equal_shares':
      return minutes(f.closes) !== null && (f.quantity === '' || count(f.quantity) !== null);
    case 'commons':
      return true;
  }
}

/** The form as the zome takes it; null for no rule. */
export function shareFromForm(f: ShareForm): Distribution | null {
  if (f.rule === '') return null;
  const lottery = f.rule === 'lottery';
  const dated = lottery || f.rule === 'equal_shares';
  return {
    rule: f.rule,
    item: f.item.trim(),
    quantity: f.rule === 'commons' ? null : count(f.quantity),
    closes_after: dated ? minutes(f.closes) : null,
    draw_after: lottery ? minutes(f.draw) : null,
    rotation: f.rule !== 'commons' && f.rotation,
  };
}

export function ruleLabel(rule: ShareRule): string {
  return t(SHARE_RULES.find((r) => r.value === rule)?.label ?? rule);
}

/** The review step's line: "Lottery · Veggie boxes". */
export function shareSummary(f: ShareForm): string {
  if (f.rule === '') return t('No rule');
  return [ruleLabel(f.rule), f.item.trim(), f.quantity.trim()].filter(Boolean).join(' · ');
}

/** governance `DistributionView`, with agents as strings. */
export interface DistributionView {
  plan: string;
  rule: ShareRule;
  item: string;
  quantity: number | null;
  closes_after: number | null;
  draw_after: number | null;
  /** When the activity started this round (microseconds); null before it starts. */
  started: number | null;
  /** This round's cut-off and draw (microseconds), once started. */
  closes: number | null;
  draw: number | null;
  rotation: boolean;
  approved: boolean;
  /** The project is in Activity with this plan: claims are taken only then. */
  active: boolean;
  order: string[];
  given: number;
  decided: boolean;
  missed: string[];
  claimed: boolean;
}

/** Whether claims are open now (the zome refuses one otherwise). */
export function claimsOpen(v: DistributionView, nowMs: number): boolean {
  if (!v.active || v.rule === 'commons') return false;
  if (v.rule === 'first_come') return true;
  return v.closes !== null && nowMs * 1000 <= v.closes;
}

/** "about 2 each" for equal shares, when the expected total is known. */
export function shareEach(v: DistributionView): string | null {
  if (v.rule !== 'equal_shares' || v.quantity === null || v.order.length === 0) return null;
  const each = v.quantity / v.order.length;
  return t('about {n} each', { n: each >= 10 ? Math.floor(each) : Math.round(each * 10) / 10 });
}

/** "Fri 12 Dec, 6 pm", in the display time zone. */
export function shareWhen(micros: number): string {
  return new Date(micros / 1000).toLocaleString(
    locale(),
    inZone({
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    }),
  );
}

/** "3 days", "5 hours", "under an hour" until `micros`. */
export function timeLeft(micros: number, nowMs: number): string {
  const hours = Math.floor((micros / 1000 - nowMs) / 3_600_000);
  if (hours >= 48) return t('{n} days', { n: Math.floor(hours / 24) });
  if (hours >= 1) return t('{n} hours', { n: hours });
  return t('under an hour');
}

/** "3 days" after the activity starts, from the plan's minutes. */
export function afterStart(minutes: number): string {
  const days = Math.round(minutes / MINUTES_A_DAY);
  if (days >= 1) return days === 1 ? t('1 day') : t('{n} days', { n: days });
  const hours = Math.round(minutes / 60);
  return hours >= 1 ? t('{n} hours', { n: hours }) : t('{n} minutes', { n: minutes });
}
