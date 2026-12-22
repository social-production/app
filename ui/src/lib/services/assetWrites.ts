import { t } from '#lib/i18n/index.ts';
import { callCell, stringToHash, type ActionHash } from '#lib/holo/index.ts';

import { listHoldingBodies } from './holding.ts';
import { listPeople, myAgent, namesOf } from './people.ts';
import { cellFor } from './projects.ts';

/** Starting a fund and recording a gift (ADR 0136; approved mockups "Fund" and "Group"). */

export interface FundInput {
  /** The project raising it (the manager itself for running costs). */
  space: string;
  manager: string;
  /** The holding body's id. */
  holder: string;
  title: string;
  description: string;
  priceLink: string;
  /** Cents. */
  total: number;
  currency: string;
  useUp: boolean;
  /** Milliseconds. */
  deadline: number;
}

export interface GiftInput {
  manager: string;
  holder: string;
  name: string;
  category: string;
  counting: 'each' | 'quantity';
  count: number;
  unit: string;
  description: string;
  /** `putScopeImage` hashes. */
  photos: string[];
}

const micros = (ms: number) => ms * 1000;

/** A space's own id (its charter hash), which the network compares, not its directory id. */
const spaceId = (cell: Awaited<ReturnType<typeof cellFor>>) =>
  callCell<ActionHash>(cell, 'project', 'space', null);

async function membership(cell: Awaited<ReturnType<typeof cellFor>>): Promise<ActionHash> {
  const m = await callCell<ActionHash | null>(cell, 'project', 'my_membership', null);
  if (!m) throw new Error(t('Join this project first.'));
  return m;
}

/**
 * Start the fund in the raising space and propose it there (with the proposer's Yes); a fund
 * for another project's assets is mirrored into the manager, whose members vote on their half.
 */
export async function startFund(f: FundInput): Promise<void> {
  const cell = await cellFor(f.space);
  const managerCell = f.manager === f.space ? cell : await cellFor(f.manager);
  const fund = await callCell<ActionHash>(cell, 'assets', 'start_fund', {
    space: await spaceId(cell),
    membership: await membership(cell),
    manager: await spaceId(managerCell),
    holder: stringToHash(f.holder),
    title: f.title.trim(),
    description: f.description.trim(),
    price_link: f.priceLink.trim(),
    total: f.total,
    currency: f.currency,
    use_up: f.useUp,
    deadline: micros(f.deadline),
  });
  const mine = await callCell<ActionHash>(cell, 'governance', 'propose', {
    Asset: { Fund: { fund, source: null } },
  });
  if (f.manager === f.space) return;
  await callCell<ActionHash>(managerCell, 'governance', 'propose', {
    Asset: { Fund: { fund, source: mine } },
  });
}

/** Record donated goods in the manager; they count once members vote that they're here. */
export async function recordGift(g: GiftInput): Promise<void> {
  const cell = await cellFor(g.manager);
  const asset = await callCell<ActionHash>(cell, 'assets', 'record_asset', {
    manager: await spaceId(cell),
    membership: await membership(cell),
    holder: stringToHash(g.holder),
    name: g.name.trim(),
    category: g.category,
    counting: g.counting,
    count: g.count,
    unit: g.counting === 'quantity' ? g.unit.trim() : null,
    description: g.description.trim(),
    place: null,
    photos: g.photos.map(stringToHash),
    source: 'Donated',
  });
  await callCell<ActionHash>(cell, 'governance', 'propose', { Asset: { Accept: { asset } } });
}

/**
 * A side signs a hand-over of request `request` (its own half) and proposes it to its members:
 * the manager `Sent` when the item leaves and `Returned` when it is back (ADR 0138: the manager
 * alone confirms a return); the borrowing space `Received` when it arrives.
 */
export async function signHandOver(
  space: string,
  request: string,
  side: 'Sent' | 'Received' | 'Returned',
  note: string,
  photos: string[] = [],
): Promise<void> {
  const cell = await cellFor(space);
  const hand_over = await callCell<ActionHash>(cell, 'assets', 'sign_hand_over', {
    request: stringToHash(request),
    side,
    membership: await membership(cell),
    note: note.trim(),
    photos: photos.map(stringToHash),
  });
  await callCell<ActionHash>(cell, 'governance', 'propose', { Asset: { HandOver: { hand_over } } });
}

/** From 30 days overdue, the managing project may vote a loan written off (ADR 0138). */
export async function writeOffLoan(
  manager: string,
  request: string,
  reason: string,
): Promise<void> {
  await callCell<ActionHash>(await cellFor(manager), 'governance', 'propose', {
    Asset: { WriteOffLoan: { request: stringToHash(request), reason: reason.trim() } },
  });
}

/** The holding bodies whose purchasers include you: you record their funds' payments. */
export async function myPurchasing(): Promise<Set<string>> {
  const [me, bodies] = await Promise.all([myAgent(), listHoldingBodies()]);
  return new Set(bodies.filter((b) => b.purchasers.includes(me)).map((b) => b.id));
}

export interface PaymentInput {
  /** The fund's space (where it is listed). */
  space: string;
  fund: string;
  /** Cents. */
  amount: number;
  /** A username, or empty for a private donor. */
  donor: string;
  /** The payment's id in the body's account, so one payment is recorded once. */
  reference: string;
  /** For a refund: the donation paid back. */
  refundOf: string | null;
}

async function agentNamed(name: string): Promise<string> {
  const people = await listPeople();
  const names = await namesOf(people);
  const found = people.find((a) => names[a]?.toLowerCase() === name.trim().toLowerCase());
  if (!found) throw new Error(t('No one is called {name}.', { name: name.trim() }));
  return found;
}

/**
 * A purchaser records a payment their body's account shows (ADR 0139), or a refund. A private
 * donor's name isn't recorded here: the body's own account keeps it under the reference.
 */
export async function recordPayment(p: PaymentInput): Promise<void> {
  const donor = p.donor.trim()
    ? { Named: stringToHash(await agentNamed(p.donor)) }
    : // The body's own account keeps who it was (ADR 0139); the network gets an opaque token.
      { Private: crypto.getRandomValues(new Uint8Array(32)) };
  await callCell<ActionHash>(await cellFor(p.space), 'assets', 'record_payment', {
    fund: stringToHash(p.fund),
    amount: p.amount,
    donor,
    reference: p.reference.trim(),
    refund_of: p.refundOf ? stringToHash(p.refundOf) : null,
  });
}
