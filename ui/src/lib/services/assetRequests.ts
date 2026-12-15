import type { Getting } from '#lib/domain/assets.ts';
import type { HoldingBody } from '#lib/domain/holding.ts';
import type { LoanItem } from '#lib/domain/loans.ts';
import { callCell, stringToHash, type ActionHash } from '#lib/holo/index.ts';

import { listHoldingBodies } from './holding.ts';
import { isPrivateSeed } from '#lib/domain/projects.ts';
import { loanFlags, loanKey, PRIVATE_EVENT } from './loans.ts';
import { myAgent } from './people.ts';
import { cellFor, getProject } from './projects.ts';

/** Requesting an asset (ADR 0136): the requester's half, then its mirror in the manager. */

export interface Manager {
  /** The asset management project's listing id. */
  id: string;
  title: string;
  body: HoldingBody;
}

export interface RequestInput {
  /** The requesting project or event. */
  space: string;
  /** Its network seed and title: how its loans are found and named (ADR 0138). */
  spaceSeed: string;
  spaceName: string;
  manager: string;
  asset: string;
  count: number;
  useUp: boolean;
  /** Milliseconds. */
  from: number;
  until: number | null;
  note: string;
  getting: Getting;
}

/** The bodies that can hold assets now (approved or in grace) and have opened their project. */
export function managingBodies(bodies: HoldingBody[]): (HoldingBody & { project: string })[] {
  return bodies.filter(
    (b): b is HoldingBody & { project: string } =>
      !!b.project && (b.standing === 'approved' || b.standing === 'grace'),
  );
}

/** The asset management project's title, or the body's legal name. */
export function managerTitle(body: HoldingBody & { project: string }): Promise<string> {
  return getProject(body.project).then(
    (p) => p.charter?.title ?? body.legalName,
    () => body.legalName,
  );
}

/** The bodies that can hold assets now (approved or in grace) and have opened their project. */
export function managingBodies(bodies: HoldingBody[]): (HoldingBody & { project: string })[] {
  return bodies.filter(
    (b): b is HoldingBody & { project: string } =>
      !!b.project && (b.standing === 'approved' || b.standing === 'grace'),
  );
}

/** The asset management project's title, or the body's legal name. */
export function managerTitle(body: HoldingBody & { project: string }): Promise<string> {
  return getProject(body.project).then(
    (p) => p.charter?.title ?? body.legalName,
    () => body.legalName,
  );
}

/** The asset management projects of approved holding bodies (each body opens one). */
export async function assetManagers(): Promise<Manager[]> {
  const found = await Promise.all(
    managingBodies(await listHoldingBodies()).map(async (body) => ({
      id: body.project,
      title: await managerTitle(body),
      body,
    })),
  );
  return found.sort((a, b) => a.title.localeCompare(b.title));
}

const micros = (ms: number) => ms * 1000;

function motion(
  r: RequestInput,
  source: ActionHash | null,
  forSpace: { seed: string; name: string },
) {
  return {
    Asset: {
      Request: {
        asset: stringToHash(r.asset),
        away: null,
        count: r.count,
        use_up: r.useUp,
        from: micros(r.from),
        until: r.until === null ? null : micros(r.until),
        for_user: false,
        for_space: forSpace,
        note: r.note.trim(),
        source,
        getting: r.getting,
      },
    },
  };
}

/**
 * File the request in the requesting space (with the proposer's Yes) and mirror it into the
 * manager, where its members vote on their half. Filing the mirror again returns the first.
 */
export async function requestAsset(r: RequestInput): Promise<void> {
  // Its own members see its name; a private event shows the lenders only "A private event" and a key they can't join by.
  const hidden = isPrivateSeed(r.spaceSeed);
  const seed = await loanKey(r.spaceSeed);
  const inside = { seed, name: r.spaceName };
  const forSpace = { seed, name: hidden ? PRIVATE_EVENT : r.spaceName };
  const mine = await callCell<ActionHash>(
    await cellFor(r.space),
    'governance',
    'propose',
    motion(r, null, inside),
  );
  await callCell<ActionHash>(
    await cellFor(r.manager),
    'governance',
    'propose',
    motion(r, mine, forSpace),
  );
}

/** Your and this space's overdue loans: a warning before you ask, never a block (ADR 0138). */
export async function myFlags(space: string, seed: string): Promise<LoanItem[]> {
  return loanFlags(space, await myAgent(), seed);
}
