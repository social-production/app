import type { LoanItem } from '#lib/domain/loans.ts';
import {
  callCell,
  commonsCell,
  hashToString,
  stringToHash,
  type ActionHash,
  type AgentPubKey,
} from '#lib/holo/index.ts';

import { cellFor, type ProjectRef } from './projects.ts';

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

/** Your loans as custodian, for the private My loans list. Every space shares the commons cell. */
export async function myLoans(): Promise<LoanItem[]> {
  const wire = await callCell<LoanWire[]>(await commonsCell(), 'assets', 'my_loans', null);
  return wire.map(fromWire);
}

/** The overdue loans that flag a request by `custodian` for the space `seed`. */
export async function loanFlags(
  via: ProjectRef,
  custodian: string,
  seed: string | null,
): Promise<LoanItem[]> {
  const wire = await assets<LoanWire[]>(via, 'loan_flags', {
    custodian: stringToHash(custodian),
    for_space: seed,
  });
  return wire.map(fromWire);
}
