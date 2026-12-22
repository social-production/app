/**
 * How a project shares what it makes (LAUNCH §6, ADR 0141, owner 9 Dec). The Distribution plan
 * ticks every method the project may use. During Activity, members register what was made as
 * batches (`stock.ts`), each picking one method; people join a batch's list ("I'd like one"),
 * each hand-out (an activity on a stage of the distribution plan) serves it by that method, and
 * whoever hands out ticks people off, which takes them off the list.
 */

import { locale, t } from '#lib/i18n/index.ts';
import { inZone } from './zone.ts';

export type ShareRule = 'first_come' | 'lottery' | 'equal_shares' | 'commons' | 'deliver';

/** project_integrity::Distribution. */
export interface Distribution {
  methods: ShareRule[];
  rotation: boolean;
}

export interface ShareForm {
  /** Empty: no methods (software is simply published; free text still says how). */
  methods: ShareRule[];
  rotation: boolean;
}

export const SHARE_RULES: { value: ShareRule; label: string; hint: string }[] = [
  {
    value: 'first_come',
    label: t('First come, first served'),
    hint: t('Each hand-out serves an item’s list in the order people joined it.'),
  },
  {
    value: 'lottery',
    label: t('Lottery'),
    hint: t(
      'When a hand-out starts, a draw anyone can check picks who gets what’s in stock. Later arrivals get any left over.',
    ),
  },
  {
    value: 'equal_shares',
    label: t('Equal shares'),
    hint: t(
      'Everyone on an item’s list when a hand-out starts splits it. Later arrivals get any left over.',
    ),
  },
  {
    value: 'commons',
    label: t('Open commons'),
    hint: t('No list: take what you need, on trust. A pantry, a library, a seed bank.'),
  },
  {
    value: 'deliver',
    label: t('Deliver to other projects'),
    hint: t(
      'Each batch names a project it goes to, such as a warehouse, which shares it by its own methods.',
    ),
  },
];

export const SHARE_STEP = {
  id: 'distribution-rule',
  question: t('How can it be shared?'),
  helper: t(
    'Tick all that apply. No amounts here: during Activity, whoever makes something adds it from the + menu, picks one of these, and members confirm it.',
  ),
} as const;

export function emptyShareForm(): ShareForm {
  return { methods: [], rotation: true };
}

/** Tick or untick a method; rotation goes with a lottery. */
export function toggleMethod(f: ShareForm, rule: ShareRule): ShareForm {
  const methods = f.methods.includes(rule)
    ? f.methods.filter((m) => m !== rule)
    : SHARE_RULES.map((r) => r.value).filter((m) => m === rule || f.methods.includes(m));
  return { methods, rotation: f.rotation };
}

/** The form as the zome takes it; null for no methods. */
export function shareFromForm(f: ShareForm): Distribution | null {
  if (f.methods.length === 0) return null;
  return { methods: f.methods, rotation: f.methods.includes('lottery') && f.rotation };
}

export function ruleLabel(rule: ShareRule): string {
  return t(SHARE_RULES.find((r) => r.value === rule)?.label ?? rule);
}

/** The review step's line: "Lottery, Deliver to other projects". */
export function shareSummary(f: ShareForm): string {
  if (f.methods.length === 0) return t('No methods');
  return f.methods.map(ruleLabel).join(', ');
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
  batch: string;
  rule: ShareRule;
  item: string;
  unit: string;
  /** How much the batch held. */
  amount: number;
  /** How much each person gets. */
  each: number;
  /** Lent and comes back (ADR 0144). */
  durable: boolean;
  /** The holding body with legal title, when one was picked. */
  holder: string | null;
  rotation: boolean;
  /** How much nobody has taken yet, at any hand-out. */
  inStock: number;
  goneOff: boolean;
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
  /** Of what the batch had at the hand-out's start, how much nobody has taken. */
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
  /** A lent thing that came back. */
  returned: boolean;
}

/** What a queue row's button does. */
export type QueueAction = 'tick' | 'undo' | 'dispute' | 'undispute' | 'back';

/** Ticks say how much was taken when shares differ or more is up for grabs (owner, 9 Dec). */
export function amountsMatter(v: DistributionView): boolean {
  return v.left !== null && (v.rule === 'equal_shares' || (v.spare ?? 0) > 0);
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
  if (v.rule !== 'equal_shares' || v.order.length === 0) return null;
  if (v.decided) return String(v.share);
  const each = v.inStock / v.order.length;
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
