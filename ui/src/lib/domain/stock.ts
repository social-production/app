/**
 * What a project has produced to share (ADR 0141, owner 9 Dec; mockup "Activity: stock under the
 * calendar"). Any member registers a batch from the + menu: a photo, what and how much, an
 * optional use-by date, and one of the plan's methods. Members confirm it by vote. Each batch
 * stays its own item, named with its date ("Veggie boxes · 14 Dec"), with its own list. A batch
 * delivered to another project shows "On the way" in both until members there vote it arrived.
 */

import { locale, t } from '#lib/i18n/index.ts';
import type { DistributionView, ShareRule } from './distribution.ts';
import type { VoteChoice } from './governance.ts';
import { inZone } from './zone.ts';

export const ITEM_MAX = 80;
export const UNIT_MAX = 20;
export const AMOUNT_MAX = 100_000;

/** project_integrity::Batch, with hashes as strings and times in microseconds. */
export interface Batch {
  item: string;
  amount: number;
  unit: string;
  photo: string | null;
  useBy: number | null;
  /** Empty on a delivery that hasn't arrived here yet. */
  method: ShareRule | '';
  to: { project: string; seed: string; name: string; service: boolean } | null;
  from: { project: string; seed: string; name: string; batch: string } | null;
  /** The earlier batch whose waiting list moves onto this one when it runs out. */
  follows: string | null;
  /** How much each person gets (one by default). */
  each: number;
  /** The directory holding body with legal title (ADR 0144), when one was picked. */
  holder: string | null;
  /** Lent and comes back, rather than passed on. */
  durable: boolean;
}

export type StockStatus =
  | 'voting'
  | 'rejected'
  | 'in-stock'
  | 'gone-off'
  /** Sent from here; the receiving project hasn't said it arrived. */
  | 'on-the-way'
  | 'delivered'
  /** Sent here; nobody here has proposed it arrived. */
  | 'incoming'
  /** Sent here; members are voting that it arrived (owner, 9 Dec). */
  | 'arriving';

export interface StockItem {
  id: string;
  batch: Batch;
  author: string;
  /** Milliseconds. */
  createdAt: number;
  status: StockStatus;
  /** The vote while it's open. */
  vote: {
    yes: number;
    no: number;
    required: number;
    population: number;
    myVote: VoteChoice | null;
  } | null;
  /** Its list and hand-out, once in stock and shared by a method with a list or open commons. */
  view: DistributionView | null;
  /** The open vote that a delivery arrived here, and the method it proposes. */
  arrival: { id: string; method: ShareRule } | null;
  /** The latest use-by check. */
  check: { goneOff: boolean; by: string; at: number } | null;
}

/** "Veggie boxes · 14 Dec": batches of the same thing are told apart by their date. */
export function itemLabel(s: StockItem): string {
  const day = new Date(s.createdAt).toLocaleDateString(
    locale(),
    inZone({ day: 'numeric', month: 'short' }),
  );
  return `${s.batch.item} · ${day}`;
}

/** Past its use-by date and nobody has said it's still good since. */
export function pastUseBy(s: StockItem, nowMs: number): boolean {
  const useBy = s.batch.useBy;
  if (useBy === null || useBy / 1000 > nowMs || s.status !== 'in-stock') return false;
  return !s.check || s.check.at < useBy;
}

/** "40 boxes", "120 kg". */
export function amountLabel(amount: number, unit: string): string {
  return `${amount} ${unit}`;
}

export interface BatchForm {
  photo: File | null;
  item: string;
  amount: string;
  unit: string;
  /** yyyy-mm-dd, or empty. */
  useBy: string;
  method: ShareRule | '';
  to: { id: string; name: string } | null;
  service: boolean;
  /** An earlier batch of the same thing; null for something new. */
  follows: string | null;
  each: string;
  holder: string | null;
  durable: boolean;
}

export function emptyBatchForm(methods: ShareRule[]): BatchForm {
  return {
    photo: null,
    item: '',
    amount: '',
    unit: '',
    useBy: '',
    method: methods.length === 1 ? (methods[0] ?? '') : '',
    to: null,
    service: false,
    follows: null,
    each: '1',
    holder: null,
    durable: false,
  };
}

export function amountOf(text: string): number | null {
  const n = Number(text);
  return text.trim() !== '' && Number.isInteger(n) && n >= 1 && n <= AMOUNT_MAX ? n : null;
}

/** Each person gets 1 up to the whole amount. */
export function eachFits(f: BatchForm): boolean {
  const amount = amountOf(f.amount);
  const each = amountOf(f.each);
  return amount !== null && each !== null && each <= amount;
}

/** What `sp_distribution::check_batch` asks for. */
export function batchReady(f: BatchForm): boolean {
  const item = f.item.trim();
  const unit = f.unit.trim();
  return (
    item !== '' &&
    item.length <= ITEM_MAX &&
    unit !== '' &&
    unit.length <= UNIT_MAX &&
    amountOf(f.amount) !== null &&
    eachFits(f) &&
    f.method !== '' &&
    (f.method !== 'deliver' || f.to !== null)
  );
}

/** The use-by date's end of day, in microseconds. */
export function useByMicros(date: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const end = new Date(`${date}T23:59:00`);
  return Number.isNaN(end.getTime()) ? null : end.getTime() * 1000;
}

/** The short line under an item: how much, how it's shared or where it's going. */
export function itemLine(s: StockItem, methodLabel: (r: ShareRule) => string): string {
  const b = s.batch;
  const left = s.view ? s.view.inStock : b.amount;
  const how =
    b.to !== null
      ? t('to {name}', { name: b.to.name })
      : b.from !== null
        ? t('from {name}', { name: b.from.name })
        : '';
  const parts = [amountLabel(left, b.unit)];
  if (s.view && s.view.rule !== 'commons') parts.push(t('{n} waiting', { n: s.view.waiting }));
  parts.push(b.method ? methodLabel(b.method) : '', how);
  return parts.filter(Boolean).join(' · ');
}

/** Batches a new one may follow: in stock (or gone off) and shared by a method with a list. */
export function followable(items: StockItem[]): StockItem[] {
  return items.filter(
    (s) =>
      (s.status === 'in-stock' || s.status === 'gone-off') &&
      ['first_come', 'lottery', 'equal_shares'].includes(s.batch.method),
  );
}

/** What a hand-out session gives out, for the pick-up line on its row (owner, 9 Dec: a hand-out
 * is a work session; this line is for the people collecting). */
export interface Pickup {
  items: string[];
  /** Your place on the first list you're on (1-based), or 0 when you're on none. */
  place: number;
}

/** Hand-out sessions keyed by activity id, with the items each gives out and your place. */
export function pickups(items: StockItem[], me: string): Record<string, Pickup> {
  const out: Record<string, Pickup> = {};
  for (const s of items) {
    const h = s.view?.handOut;
    if (!h || !s.view) continue;
    const p = (out[h.activity] ??= { items: [], place: 0 });
    p.items.push(s.batch.item);
    const at = s.view.order.indexOf(me);
    if (at >= 0 && p.place === 0) p.place = at + 1;
  }
  return out;
}
