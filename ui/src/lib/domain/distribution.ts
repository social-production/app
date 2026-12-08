/**
 * A distribution plan's rule (LAUNCH §6, ADR 0141, mockup approved 2 Dec; owner 9 Dec): how what
 * a project makes reaches people. Members vote on the rule with the plan. Anyone can then join
 * a standing interest list ("I'd like one"). Each hand-out (an activity on a stage of the
 * distribution plan) serves the list by the rule, and whoever hands out ticks people off, which
 * takes them off the list.
 */

import { locale, t } from '#lib/i18n/index.ts';
import { inZone } from './zone.ts';

export type ShareRule = 'first_come' | 'lottery' | 'equal_shares' | 'commons';

/** project_integrity::Distribution. */
export interface Distribution {
  rule: ShareRule;
  item: string;
  /** How many each hand-out has. */
  quantity: number | null;
  rotation: boolean;
}

export interface ShareForm {
  /** Empty: no rule (software is simply published; free text still says how). */
  rule: ShareRule | '';
  item: string;
  quantity: string;
  rotation: boolean;
}

export const SHARE_ITEM_MAX = 80;

export const SHARE_RULES: { value: ShareRule; label: string; hint: string }[] = [
  {
    value: 'first_come',
    label: 'First come, first served',
    hint: 'Each hand-out serves the list in the order people joined it.',
  },
  {
    value: 'lottery',
    label: 'Lottery',
    hint: 'When a hand-out starts, a random draw anyone can check picks who on the list gets one. Later arrivals get any left over.',
  },
  {
    value: 'equal_shares',
    label: 'Equal shares',
    hint: 'Everyone on the list when a hand-out starts gets an equal share of it. Later arrivals get any left over.',
  },
  {
    value: 'commons',
    label: 'Open commons',
    hint: 'Take what you need, on trust: a library, a pantry, a seed library. No list.',
  },
];

export const SHARE_STEP = {
  id: 'distribution-rule',
  question: t('How is it shared?'),
  helper: t(
    'Members vote on the plan, rule included. People join a list on Take part; each hand-out activity serves it by this rule.',
  ),
} as const;

export function emptyShareForm(): ShareForm {
  return { rule: '', item: '', quantity: '', rotation: true };
}

const count = (text: string): number | null => {
  const n = Number(text);
  return text.trim() !== '' && Number.isInteger(n) && n >= 1 && n <= 100000 ? n : null;
};

/** Each rule's own fields: what `sp_distribution::check_terms` asks for. */
export function shareReady(f: ShareForm): boolean {
  if (f.rule === '') return true;
  const item = f.item.trim();
  if (!item || item.length > SHARE_ITEM_MAX) return false;
  switch (f.rule) {
    case 'first_come':
    case 'lottery':
      return count(f.quantity) !== null;
    case 'equal_shares':
      return f.quantity.trim() === '' || count(f.quantity) !== null;
    case 'commons':
      return true;
  }
}

/** The form as the zome takes it; null for no rule. */
export function shareFromForm(f: ShareForm): Distribution | null {
  if (f.rule === '') return null;
  return {
    rule: f.rule,
    item: f.item.trim(),
    quantity: f.rule === 'commons' ? null : count(f.quantity),
    rotation: f.rule === 'lottery' && f.rotation,
  };
}

export function ruleLabel(rule: ShareRule): string {
  return t(SHARE_RULES.find((r) => r.value === rule)?.label ?? rule);
}

/** The review step's line: "Lottery · Veggie boxes · 20 each hand-out". */
export function shareSummary(f: ShareForm): string {
  if (f.rule === '') return t('No rule');
  const n = f.quantity.trim();
  return [ruleLabel(f.rule), f.item.trim(), n ? t('{n} each hand-out', { n }) : '']
    .filter(Boolean)
    .join(' · ');
}

/** governance `HandOutView`. */
export interface HandOut {
  activity: string;
  title: string;
  /** Microseconds. */
  startsAt: number;
  endsAt: number;
}

/** governance `DistributionView`, with agents as strings. */
export interface DistributionView {
  plan: string;
  rule: ShareRule;
  item: string;
  quantity: number | null;
  rotation: boolean;
  approved: boolean;
  /** How many are on the list now. */
  waiting: number;
  onList: boolean;
  /** Under way, else the next, else the last; null before any is planned. */
  handOut: HandOut | null;
  order: string[];
  given: number;
  decided: boolean;
  /** Ticks nobody disputed: who received one. */
  received: string[];
  missed: string[];
  /** Every tick at the hand-out shown, disputed ones included. */
  ticks: Tick[];
  /** The caller took a role at that hand-out: they tick people off. */
  handsOut: boolean;
  /** How much one person gets by default (an equal share, else one). */
  share: number;
  /** Of the hand-out's quantity, how much nobody has taken. */
  left: number | null;
  /** What's left beyond the shares still owed: up for grabs. */
  spare: number | null;
  /** How many at the back of `order` joined after the start. */
  walkUps: number;
}

/** governance `TickView`. */
export interface Tick {
  tick: string;
  who: string;
  by: string;
  amount: number;
  disputed: boolean;
  mine: boolean;
  canDispute: boolean;
  myDispute: boolean;
}

/** What a queue row's button does. */
export type QueueAction = 'tick' | 'undo' | 'dispute' | 'undispute';

/** Ticks say how much was taken when shares differ or more is up for grabs (owner, 9 Dec). */
export function amountsMatter(v: DistributionView): boolean {
  return v.quantity !== null && (v.rule === 'equal_shares' || (v.spare ?? 0) > 0);
}

/** The standing tick for someone at the hand-out shown, else their latest disputed one. */
export function tickFor(v: DistributionView, agent: string): Tick | undefined {
  const theirs = v.ticks.filter((k) => k.who === agent);
  return theirs.find((k) => !k.disputed) ?? theirs.at(-1);
}

/** Whether `agent` at `index` of the order may still take some: their share, or what's spare. */
export function mayTake(v: DistributionView, index: number): number {
  if (index < 0) return 0;
  const spare = v.spare ?? Number.POSITIVE_INFINITY;
  return index < v.given ? v.share + spare : spare;
}

export type HandOutState = 'none' | 'upcoming' | 'under-way' | 'done';

export function handOutState(v: DistributionView, nowMs: number): HandOutState {
  const h = v.handOut;
  if (!h) return 'none';
  if (nowMs * 1000 < h.startsAt) return 'upcoming';
  return nowMs * 1000 <= h.endsAt ? 'under-way' : 'done';
}

/** "about 2" (each) for equal shares, when the hand-out's total is known. */
export function shareEach(v: DistributionView): string | null {
  if (v.rule !== 'equal_shares' || v.quantity === null || v.order.length === 0) return null;
  if (v.decided) return String(v.share);
  const each = v.quantity / v.order.length;
  return t('about {n}', { n: each >= 10 ? Math.floor(each) : Math.round(each * 10) / 10 });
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
