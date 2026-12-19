import {
  callCell,
  inNativeApp,
  stringToHash,
  stripePaid,
  type StripePaid,
} from '#lib/holo/index.ts';
import type { FundItem } from '#lib/domain/assets.ts';
import { parseStripeReference } from '#lib/domain/payOptions.ts';

import { recordPayment } from './assetWrites.ts';
import { openPaymentKey } from './holding.ts';
import { getProfileOnly } from './people.ts';
import { cellFor } from './projects.ts';

/**
 * A purchaser's desktop records the Stripe donations its bodies were paid (ADR 0140), when it
 * opens a space's Assets tab: each paid Checkout Session whose reference names one of the
 * space's funds is recorded once, under Stripe's session id, as a private donor (the body's
 * Stripe account keeps who paid). Browsers, and bodies without a key, record by hand as before.
 */

/** How far back a check looks: a fund raises for at most a few months. */
const LOOK_BACK_DAYS = 120;

interface PaymentWire {
  reference: string;
}

async function recorded(space: string, fund: string): Promise<Set<string>> {
  const paid = await callCell<PaymentWire[]>(
    await cellFor(space),
    'assets',
    'fund_payments',
    stringToHash(fund),
  );
  return new Set(paid.map((p) => p.reference));
}

/** The sessions that belong to one of `funds`, in its currency, with the fund each is for. */
export function matching(paid: StripePaid[], funds: FundItem[]): [FundItem, StripePaid][] {
  const byId = new Map(funds.map((f) => [f.id, f]));
  return paid.flatMap((s) => {
    const fund = byId.get(parseStripeReference(s.reference)?.fund ?? '');
    return fund && fund.currency.toLowerCase() === s.currency ? [[fund, s]] : [];
  });
}

async function syncBody(space: string, body: string, funds: FundItem[]): Promise<number> {
  const key = await openPaymentKey(body);
  if (!key) return 0;
  const since = Math.floor(Date.now() / 1000) - LOOK_BACK_DAYS * 86_400;
  const found = matching((await stripePaid(key, since)) ?? [], funds);
  let added = 0;
  const known = new Map<string, Set<string>>();
  for (const [fund, s] of found) {
    if (!known.has(fund.id)) known.set(fund.id, await recorded(space, fund.id));
    if (known.get(fund.id)?.has(s.id)) continue;
    // A donor who chose to show their username is recorded by it (ADR 0158).
    const named = parseStripeReference(s.reference)?.donor;
    const donor = named ? ((await getProfileOnly(named).catch(() => null))?.name ?? '') : '';
    await recordPayment({
      space,
      fund: fund.id,
      amount: s.amount,
      donor,
      reference: s.id,
      refundOf: null,
    });
    known.get(fund.id)?.add(s.id);
    added++;
  }
  return added;
}

/** Record the space's new Stripe donations for every body `buyFor` lists; how many. */
export async function syncStripe(
  space: string,
  funds: FundItem[],
  buyFor: Set<string>,
): Promise<number> {
  if (!inNativeApp()) return 0;
  const bodies = [...new Set(funds.map((f) => f.holder))].filter((b) => buyFor.has(b));
  let added = 0;
  for (const body of bodies) {
    added += await syncBody(
      space,
      body,
      funds.filter((f) => f.holder === body),
    );
  }
  return added;
}
