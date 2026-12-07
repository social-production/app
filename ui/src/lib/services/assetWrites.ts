import { callCell, stringToHash, type ActionHash } from '#lib/holo/index.ts';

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

async function membership(cell: Awaited<ReturnType<typeof cellFor>>): Promise<ActionHash> {
  const m = await callCell<ActionHash | null>(cell, 'project', 'my_membership', null);
  if (!m) throw new Error('Join this project first.');
  return m;
}

/**
 * Start the fund in the raising space and propose it there (with the proposer's Yes); a fund
 * for another project's assets is mirrored into the manager, whose members vote on their half.
 */
export async function startFund(f: FundInput): Promise<void> {
  const cell = await cellFor(f.space);
  const fund = await callCell<ActionHash>(cell, 'assets', 'start_fund', {
    space: stringToHash(f.space),
    membership: await membership(cell),
    manager: stringToHash(f.manager),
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
  await callCell<ActionHash>(await cellFor(f.manager), 'governance', 'propose', {
    Asset: { Fund: { fund, source: mine } },
  });
}

/** Record donated goods in the manager; they count once members vote that they're here. */
export async function recordGift(g: GiftInput): Promise<void> {
  const cell = await cellFor(g.manager);
  const asset = await callCell<ActionHash>(cell, 'assets', 'record_asset', {
    manager: stringToHash(g.manager),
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
 * The managing project signs a hand-over of request `request` (its own half) and proposes it:
 * `Sent` when the item leaves, `Returned` when it is back (ADR 0138: the manager alone
 * confirms a return).
 */
export async function signHandOver(
  manager: string,
  request: string,
  side: 'Sent' | 'Returned',
  note: string,
): Promise<void> {
  const cell = await cellFor(manager);
  const hand_over = await callCell<ActionHash>(cell, 'assets', 'sign_hand_over', {
    request: stringToHash(request),
    side,
    membership: await membership(cell),
    note: note.trim(),
    photos: [],
  });
  await callCell<ActionHash>(cell, 'governance', 'propose', { Asset: { HandOver: { hand_over } } });
}

/** From 30 days overdue, the managing project may vote a loan written off (ADR 0138). */
export async function writeOffLoan(manager: string, request: string, reason: string): Promise<void> {
  await callCell<ActionHash>(await cellFor(manager), 'governance', 'propose', {
    Asset: { WriteOffLoan: { request: stringToHash(request), reason: reason.trim() } },
  });
}
