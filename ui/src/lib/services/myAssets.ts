import type { LoanItem } from '#lib/domain/loans.ts';
import {
  callCell,
  hashToString,
  stringToHash,
  type ActionHash,
  type AgentPubKey,
} from '#lib/holo/index.ts';

import { listHoldingBodies } from './holding.ts';
import { myLoans } from './loans.ts';
import type { NetworkFund } from './networkAssets.ts';
import { myAgent } from './people.ts';
import { cellFor } from './projects.ts';

/**
 * Assets › Mine (approved mockups "Mine" and "MineDesktop", 8 Dec): what you borrowed, the
 * holding bodies you buy for, and the donations you made with your name. Only you see it.
 */

export interface MyDonation {
  fund: NetworkFund;
  amount: number;
  at: number;
  /** The body has paid it back. */
  refunded: boolean;
}

export interface BuyingFor {
  id: string;
  name: string;
  /** Its funds that are full and waiting for a purchaser to pay. */
  waiting: number;
}

export interface Mine {
  loans: LoanItem[];
  buying: BuyingFor[];
  donations: MyDonation[];
}

interface PaymentWire {
  id: ActionHash;
  at: number;
  amount: number;
  donor: AgentPubKey | null;
  refund_of: ActionHash | null;
}

/** Your named donations to `fund`: a private donor is sealed, so those can't be listed. */
async function donationsTo(fund: NetworkFund, me: string): Promise<MyDonation[]> {
  const paid = await callCell<PaymentWire[]>(
    await cellFor(fund.manager),
    'assets',
    'fund_payments',
    stringToHash(fund.id),
  );
  const refunds = new Set(paid.flatMap((p) => (p.refund_of ? [hashToString(p.refund_of)] : [])));
  return paid
    .filter((p) => !p.refund_of && p.donor && hashToString(p.donor) === me)
    .map((p) => ({
      fund,
      amount: p.amount,
      at: Math.floor(p.at / 1000),
      refunded: refunds.has(hashToString(p.id)),
    }));
}

/** Whatever can't be read is left out, not fatal: the tab shows the rest. */
const quietly = <T>(p: Promise<T[]>): Promise<T[]> => p.catch(() => []);

export async function mine(funds: NetworkFund[]): Promise<Mine> {
  const [me, loans, bodies] = await Promise.all([
    myAgent(),
    quietly(myLoans()),
    quietly(listHoldingBodies()),
  ]);
  const buying = bodies
    .filter((b) => b.purchasers.includes(me))
    .map((b) => ({
      id: b.id,
      name: b.legalName,
      waiting: funds.filter((f) => f.holder === b.id && f.stage === 'buying').length,
    }));
  const given = await Promise.all(funds.map((f) => quietly(donationsTo(f, me))));
  return {
    loans: loans.sort((a, b) => b.from - a.from),
    buying,
    donations: given.flat().sort((a, b) => b.at - a.at),
  };
}
