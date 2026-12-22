import { msg } from '#lib/i18n/index.ts';
import type { LoanItem } from '#lib/domain/loans.ts';
import { isPrivateSeed } from '#lib/domain/projects.ts';
import {
  callCell,
  clonedSeeds,
  commonsCell,
  hashToString,
  stringToHash,
  type ActionHash,
  type AgentPubKey,
} from '#lib/holo/index.ts';

import { cellFor, getProject, type ProjectRef } from './projects.ts';

/** Loans (ADR 0138), from the project cell's `assets` zome. */

interface LoanWire {
  request: ActionHash;
  manager: ActionHash;
  custodian: AgentPubKey;
  asset: ActionHash;
  asset_name: string;
  count: number;
  use_up: boolean;
  from: number;
  until: number | null;
  for_space: { seed: string; name: string } | null;
  status: string;
  state: string | null;
  days_overdue: number;
}

const ms = (micros: number) => Math.floor(micros / 1000);

function fromWire(w: LoanWire): LoanItem {
  return {
    request: hashToString(w.request),
    manager: hashToString(w.manager),
    custodian: hashToString(w.custodian),
    asset: hashToString(w.asset),
    assetName: w.asset_name,
    count: w.count,
    useUp: w.use_up,
    from: ms(w.from),
    until: w.until === null ? null : ms(w.until),
    forSpace: w.for_space?.name ?? null,
    status: w.status,
    state: w.state,
    daysOverdue: w.days_overdue,
  };
}

const assets = async <T>(project: ProjectRef, fn: string, payload: unknown): Promise<T> =>
  callCell<T>(await cellFor(project), 'assets', fn, payload);

/** All a public request shows of a private event (owner, 8 Dec): never its name. */
export const PRIVATE_EVENT = msg('A private event');

/**
 * How a loan names the space it's for. A private event goes by a hash of its seed, never the
 * seed itself, which would let anyone who reads the request join the event's network.
 */
export async function loanKey(seed: string): Promise<string> {
  if (!isPrivateSeed(seed)) return seed;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(seed));
  const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0'));
  return `private:${hex.join('')}`;
}

/** Your private events' names by their loan key: only your own device can put them back. */
async function privateNames(): Promise<Map<string, string>> {
  const seeds = (await clonedSeeds('project')).filter(isPrivateSeed);
  const named = await Promise.all(
    seeds.map(async (seed) => {
      const title = await getProject(seed).then(
        (p) => p.charter?.title ?? '',
        () => '',
      );
      return [await loanKey(seed), title] as const;
    }),
  );
  return new Map(named.filter(([, title]) => title));
}

/** Your loans as custodian, for the private My loans list. Every space shares the commons cell. */
export async function myLoans(): Promise<LoanItem[]> {
  const wire = await callCell<LoanWire[]>(await commonsCell(), 'assets', 'my_loans', null);
  const hidden = wire.some((w) => w.for_space?.seed.startsWith('private:'));
  const names = hidden ? await privateNames() : new Map<string, string>();
  return wire.map((w) => {
    const loan = fromWire(w);
    const own = w.for_space ? names.get(w.for_space.seed) : undefined;
    return own ? { ...loan, forSpace: own } : loan;
  });
}

/** The overdue loans that flag a request by `custodian` for the space `seed`. */
export async function loanFlags(
  via: ProjectRef,
  custodian: string,
  seed: string | null,
): Promise<LoanItem[]> {
  const wire = await assets<LoanWire[]>(via, 'loan_flags', {
    custodian: stringToHash(custodian),
    for_space: seed === null ? null : await loanKey(seed),
  });
  return wire.map(fromWire);
}
