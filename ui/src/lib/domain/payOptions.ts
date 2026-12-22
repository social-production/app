import { t } from '#lib/i18n/index.ts';

/**
 * A holding body's ways to be paid (ADR 0139, owner 8 Dec): any of a Stripe payment link, a
 * PayPal link, another payment page and bank details. They travel in the body's one `pay` text
 * (at most 500 characters), one `kind: value` per line. Text saved before this, a bare link or
 * bank details, still reads.
 */

export type PayKind = 'stripe' | 'paypal' | 'link' | 'bank';

export type PayOptions = Partial<Record<PayKind, string>>;

export const PAY_KINDS: PayKind[] = ['stripe', 'paypal', 'link', 'bank'];

export const PAY_MAX = 500;

const STRIPE = /^https:\/\/(buy|donate)\.stripe\.com\/\S+$/;
const PAYPAL = /^https:\/\/(www\.)?(paypal\.com|paypal\.me)\/\S+$/;
const LINK = /^https:\/\/\S+$/;

/** Bank details keep their line breaks as " · " so each option stays on one line. */
const oneLine = (s: string) =>
  s
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .join(' · ');

function kindOfLink(url: string): PayKind {
  return STRIPE.test(url) ? 'stripe' : PAYPAL.test(url) ? 'paypal' : 'link';
}

export function parsePay(raw: string | null | undefined): PayOptions {
  const text = (raw ?? '').trim();
  if (!text) return {};
  const out: PayOptions = {};
  const lines = text.split('\n');
  const tagged = lines.every((l) => /^(stripe|paypal|link|bank): /.test(l));
  if (!tagged) {
    if (LINK.test(text)) return { [kindOfLink(text)]: text };
    return { bank: oneLine(text) };
  }
  for (const l of lines) {
    const at = l.indexOf(': ');
    out[l.slice(0, at) as PayKind] = l.slice(at + 2).trim();
  }
  return out;
}

export function formatPay(o: PayOptions): string | null {
  const lines = PAY_KINDS.flatMap((k) => {
    const v = k === 'bank' ? oneLine(o[k] ?? '') : (o[k] ?? '').trim();
    return v ? [`${k}: ${v}`] : [];
  });
  return lines.length ? lines.join('\n') : null;
}

/** What's wrong with the options, if anything: an English message for `t()`. */
export function payProblem(o: PayOptions): string | null {
  const s = (o.stripe ?? '').trim();
  const p = (o.paypal ?? '').trim();
  const l = (o.link ?? '').trim();
  if (s && !STRIPE.test(s)) return t('A Stripe link starts with https://buy.stripe.com/');
  if (p && !PAYPAL.test(p))
    return t('A PayPal link starts with https://paypal.me/ or https://www.paypal.com/');
  if (l && !LINK.test(l)) return t('A payment page link starts with https://');
  if ((formatPay(o) ?? '').length > PAY_MAX)
    return t('All payment details together fit in 500 characters.');
  return null;
}

/** Bank details as they were typed, one item per line. */
export const bankLines = (s: string | undefined): string => (s ?? '').split(' · ').join('\n');

export const PAY_LABELS: Record<PayKind, string> = {
  stripe: t('Pay by card (Stripe)'),
  paypal: t('Pay with PayPal'),
  link: t('Pay on its payment page'),
  bank: t('Bank transfer'),
};

/** A short code the donor's payment carries, so purchasers can match it (ADR 0140). */
export function donationCode(random: () => number = Math.random): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => letters[Math.floor(random() * letters.length)]).join('');
}

/** What a Stripe payment carries (ADR 0140): the fund it's for and the donor's code, so a
 * purchaser's desktop can record it against that fund, and the donor's key when they chose to
 * show their username (ADR 0158). Stripe allows letters, digits, `-` and `_`, which is all a
 * fund id, a code and a key use. */
export function stripeReference(fund: string, code: string, donor?: string | null): string {
  return donor ? `${fund}_${code}_${donor}` : `${fund}_${code}`;
}

/** The fund, code and named donor in a Stripe payment's reference, or null if it isn't ours. */
export function parseStripeReference(
  ref: string,
): { fund: string; code: string; donor: string | null } | null {
  const m = /^([A-Za-z0-9_-]+?)_([A-Z2-9]{6})(?:_(uhCAk[A-Za-z0-9_-]{48}))?$/.exec(ref);
  return m?.[1] && m[2] ? { fund: m[1], code: m[2], donor: m[3] ?? null } : null;
}

/** A Stripe payment link with the code as its `client_reference_id`; other links unchanged. */
export function withReference(url: string, code: string): string {
  if (!STRIPE.test(url)) return url;
  const u = new URL(url);
  u.searchParams.set('client_reference_id', code);
  return u.toString();
}
