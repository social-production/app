import type { FundItem } from './assets.ts';

/**
 * The Donate sheet's amounts (approved mockup "Donate", 3 Dec): three round amounts and
 * whatever is left to raise, smallest first, in the currency's smallest unit (cents).
 */
export function donateChoices(fund: Pick<FundItem, 'total' | 'raised'>): number[] {
  const left = Math.max(0, fund.total - fund.raised);
  const round = [1000, 2500, 5000].filter((c) => left === 0 || c < left);
  return [...new Set([...round, ...(left > 0 ? [left] : [])])].sort((a, b) => a - b);
}

/** An amount typed in whole or decimal units ("25", "12.50", "$12"), in cents; 0 if none. */
export function typedCents(text: string): number {
  const n = Number(text.replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0;
}

/** How full the bar is now, and how much more this gift would add, in percent. */
export function barParts(
  fund: Pick<FundItem, 'total' | 'raised'>,
  gift: number,
): { now: number; yours: number } {
  if (fund.total <= 0) return { now: 0, yours: 0 };
  const now = Math.min(100, (fund.raised / fund.total) * 100);
  const yours = Math.min(100 - now, (gift / fund.total) * 100);
  return { now, yours };
}
