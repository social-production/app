import { locale, msg, t } from '#lib/i18n/index.ts';
import { shortDate } from './botReview.ts';
import type { HandOverStep } from './handOver.ts';

/**
 * Assets, funds and requests in a project (ADR 0136). Money is in the currency's smallest unit
 * (cents); times are milliseconds.
 */

export interface AssetItem {
  id: string;
  name: string;
  category: string;
  /** `each`, `quantity` or `booked`. */
  counting: string;
  count: number;
  unit: string | null;
  description: string;
  placeLabel: string;
  /** `awaiting` (not yet taken in), `held` or `written_off`. */
  status: string;
  /** How many are lent out now. */
  lent: number;
  damageReports: number;
  donated: boolean;
  /** Its first photo's hash (`scopeImageUrl`). */
  photo: string | null;
  /** The holding body that legally holds it. */
  holderId: string;
}

export interface FundItem {
  id: string;
  title: string;
  description: string;
  total: number;
  raised: number;
  currency: string;
  donors: number;
  useUp: boolean;
  deadline: number;
  /** `proposed`, `raising`, `buying`, `check_receipt`, `done`, `refunded` or `rejected`. */
  stage: string;
  /** `low`, `mid`, `high` or `full`. */
  band: string;
  /** The holding body's id: its purchasers record payments. */
  holder: string;
  /** Refunds the body still owes. */
  owed: { donation: string; amount: number }[];
  /** The purchaser who posted its receipt: they bought it. */
  buyer: string | null;
}

/** How a requested asset gets there (LAUNCH A3): collected, delivered by a service, or a fund
 * raised for the delivery. */
export type Getting = 'Collect' | 'Delivery' | 'Fund';

export const GETTING_LABELS: Record<Getting, string> = {
  Collect: t('Pick it up'),
  Delivery: msg('Delivery'),
  Fund: t('Fund it'),
};

export interface AssetRequestItem {
  id: string;
  asset: string;
  count: number;
  useUp: boolean;
  from: number;
  until: number | null;
  forUser: boolean;
  note: string;
  getting: Getting;
  /** `open`, `passed` or `rejected`. */
  status: string;
  won: boolean;
  handedOver: boolean;
  /** The manager's half of a request made by another space. */
  mirrored: boolean;
  /** Who asked: the custodian (ADR 0138). */
  custodian: string;
  /** The space it is for, by name. */
  forSpace: string | null;
  /** The manager's "received back" hand-over, once signed. */
  returned: string | null;
  sent: string | null;
  received: string | null;
  /** Every signed hand-over of either half, oldest first. */
  steps: HandOverStep[];
  /** A passed lend's `booked`, `out`, `overdue`, `returned` or `written_off`. */
  state: string | null;
  daysOverdue: number;
  /** While open: the custodian's or space's overdue loans (a flag, never a block). */
  flags: number;
  /** The asset's name from its managing project: the borrower's half has no inventory. */
  assetName: string;
}

/** What an asset's status line says: "3 here", "In use", "Broken?", "Written off". */
export function assetState(a: AssetItem): { label: string; tone: 'here' | 'use' | 'bad' | 'off' } {
  if (a.status === 'written_off') return { label: t('Written off'), tone: 'off' };
  if (a.status === 'awaiting') return { label: t('Not yet here'), tone: 'off' };
  if (a.damageReports > 0) return { label: t('Broken?'), tone: 'bad' };
  const here = Math.max(0, a.count - a.lent);
  if (here === 0) return { label: t('In use'), tone: 'use' };
  if (a.counting === 'each' && a.count > 1)
    return { label: t('{n} here', { n: here }), tone: 'here' };
  return { label: t('Here'), tone: 'here' };
}

/** Whether it can be used now, in words: "Free", "1 of 2 free", "200 kg left", "In use". */
export function availability(a: AssetItem): { label: string; tone: string } {
  const s = assetState(a);
  if (s.tone === 'bad' || s.tone === 'off') return s;
  const here = Math.max(0, a.count - a.lent);
  if (a.counting === 'booked')
    return a.lent ? { label: t('Booked'), tone: 'use' } : { label: t('Free'), tone: 'here' };
  if (here === 0) return { label: t('In use'), tone: 'use' };
  if (a.unit) return { label: t('{n} left', { n: `${here} ${a.unit}` }), tone: 'here' };
  if (a.count === 1) return { label: t('Free'), tone: 'here' };
  return here === a.count
    ? { label: t('{n} free', { n: here }), tone: 'here' }
    : { label: t('{n} of {m} free', { n: here, m: a.count }), tone: 'here' };
}

/** An inventory row's columns: how many in all, in storage, and out in use. A booked space
 * has no count: free or booked. A problem (broken, written off, not yet here) is a tag. */
export function assetColumns(a: AssetItem): {
  qty: string;
  stored: string;
  inUse: string;
  /** Whether any of it is out now (the In use figure reads blue). */
  out: boolean;
  tag: { label: string; tone: string } | null;
} {
  const s = assetState(a);
  const tag = s.tone === 'bad' || s.tone === 'off' ? s : null;
  if (a.counting === 'booked')
    return {
      qty: '—',
      stored: a.lent ? '—' : t('Free'),
      inUse: a.lent ? t('Booked') : '—',
      out: a.lent > 0,
      tag,
    };
  const unit = a.unit ? ` ${a.unit}` : '';
  const out = Math.min(a.lent, a.count);
  const here = a.status === 'awaiting' || a.status === 'written_off' ? 0 : a.count - out;
  return {
    qty: `${a.count}${unit}`,
    stored: `${here}${unit}`,
    inUse: `${out}${unit}`,
    out: out > 0,
    tag,
  };
}

/** "34 of 60", "3", "—" for a booked space. */
export function assetQuantity(a: AssetItem): string {
  if (a.counting === 'booked') return '—';
  const unit = a.unit ? ` ${a.unit}` : '';
  return `${a.count}${unit}`;
}

/** A project's requests by who they wait on: what is overdue, then what waits for a vote; what is
 * with the project now; and what its own things are lent out for. */
export function byNeed(
  requests: AssetRequestItem[],
  now: number,
): Record<'urgent' | 'withUs' | 'lent', AssetRequestItem[]> {
  const passed = requests.filter((r) => r.status === 'passed');
  const overdue = passed.filter((r) => !r.useUp && r.state === 'overdue');
  return {
    urgent: [...overdue, ...requests.filter((r) => r.status === 'open')],
    withUs: passed.filter(
      (r) => r.won && (r.useUp || (r.until ?? 0) > now) && !overdue.includes(r),
    ),
    lent: passed.filter((r) => !r.useUp && ['booked', 'out'].includes(r.state ?? '')),
  };
}

/** Funds still under way (not finished or failed). */
export const LIVE_STAGES = ['proposed', 'raising', 'buying', 'check_receipt'];

/** "$288" from 28800 cents in AUD. */
export function money(cents: number, currency: string): string {
  try {
    return new Intl.NumberFormat(locale(), {
      style: 'currency',
      currency,
      maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
    }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency}`;
  }
}

export const STAGE_LABELS: Record<string, string> = {
  proposed: t('Voting'),
  raising: t('Raising'),
  buying: t('Buying'),
  check_receipt: t('Check receipt'),
  done: t('Done'),
  refunded: t('Refunded'),
  rejected: t('Not agreed'),
};

/** How many purchases each purchaser made: funds that are done, by who posted the receipt. */
export function purchasesBy(funds: FundItem[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const f of funds) if (f.stage === 'done' && f.buyer) out[f.buyer] = (out[f.buyer] ?? 0) + 1;
  return out;
}

/** "Dec 26–Dec 28", or one date when it starts and ends the same day. */
export function dateSpan(from: number, until: number | null): string {
  const [first, last] = [shortDate(from), until ? shortDate(until) : ''];
  return last && last !== first ? `${first}–${last}` : first;
}
