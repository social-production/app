import type { Getting } from '#lib/domain/assets.ts';
import type { HoldingBody } from '#lib/domain/holding.ts';
import type { LoanItem } from '#lib/domain/loans.ts';
import { callCell, stringToHash, type ActionHash } from '#lib/holo/index.ts';

import { listHoldingBodies, listHoldingBodiesFast } from './holding.ts';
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

/**
 * The asset management projects of approved holding bodies (each body opens one). `show` gets those the
 * seed's quick copy knows, as their titles come (ADR 0202): your own cell can take minutes to list them on a
 * busy node. The answer itself is your cell's, which also knows what you changed a moment ago.
 */
export async function assetManagers(show?: (soFar: Manager[]) => void): Promise<Manager[]> {
  let done = false;
  if (show) {
    void listHoldingBodiesFast().then(
      (bodies) => withTitles(bodies, (found) => done || show(found)),
      () => undefined,
    );
  }
  try {
    return await withTitles(await listHoldingBodies());
  } finally {
    done = true;
  }
}

async function withTitles(
  bodies: HoldingBody[],
  each?: (found: Manager[]) => void,
): Promise<Manager[]> {
  const found: Manager[] = [];
  const sorted = () => [...found].sort((a, b) => a.title.localeCompare(b.title));
  await Promise.all(
    managingBodies(bodies).map(async (body) => {
      found.push({ id: body.project, title: await managerTitle(body), body });
      each?.(sorted());
    }),
  );
  return sorted();
}

/** The body that opened this asset management project, or null: from the seed's quick copy, else (it was
 * opened a moment ago) from your own cell. */
export async function holdingBodyOf(project: string): Promise<HoldingBody | null> {
  const here = (all: HoldingBody[]) => managingBodies(all).find((b) => b.project === project);
  const own = listHoldingBodies().then(here);
  own.catch(() => undefined); // only matters when the quick copy doesn't know it
  const quick = await listHoldingBodiesFast().then(here, () => undefined);
  return quick ?? (await own) ?? null;
}

const micros = (ms: number) => ms * 1000;

/** `forSpace` null: for the person asking (ADR 0138 §7). */
export function requestMotion(
  r: Omit<RequestInput, 'space' | 'spaceSeed' | 'spaceName'>,
  source: ActionHash | null,
  forSpace: { seed: string; name: string } | null,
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
        for_user: forSpace === null,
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
    requestMotion(r, null, inside),
  );
  await callCell<ActionHash>(
    await cellFor(r.manager),
    'governance',
    'propose',
    requestMotion(r, mine, forSpace),
  );
}

/** Your and this space's overdue loans (`seed` null: only your own): a warning before you ask,
 * never a block (ADR 0138). */
export async function myFlags(space: string, seed: string | null): Promise<LoanItem[]> {
  return loanFlags(space, await myAgent(), seed);
}
