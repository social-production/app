/** The fund and gift sheets' fields (ADR 0136). */

/** Cents from what someone typed ("$389", "1,250.50"); 0 when it isn't a price. */
export function parseCents(text: string): number {
  const clean = text.replace(/[^\d.]/g, '');
  if (!/^\d+(\.\d{0,2})?$/.test(clean)) return 0;
  return Math.round(Number(clean) * 100);
}

const CURRENCIES: Record<string, string> = {
  AU: 'AUD',
  US: 'USD',
  GB: 'GBP',
  CA: 'CAD',
  NZ: 'NZD',
  IE: 'EUR',
  DE: 'EUR',
  FR: 'EUR',
  NL: 'EUR',
};

/** The currency a holding body raises in: its first jurisdiction's country. */
export function currencyFor(jurisdictions: string[]): string {
  const country = (jurisdictions[0] ?? 'AU').slice(0, 2).toUpperCase();
  return CURRENCIES[country] ?? 'AUD';
}

/** A fund runs for at most 180 days (`sp_asset::fund`). */
export const FUND_DAYS_MAX = 180;

export const GIFT_CATEGORIES = ['tools', 'materials', 'equipment', 'space', 'vehicle', 'other'];
