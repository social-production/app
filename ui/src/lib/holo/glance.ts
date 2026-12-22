/**
 * Many projects' reads in one call (ADR 0163). The bell, unread chats and the right rail read
 * every project you're in, about eight reads each; `project.glance` runs those reads inside
 * the commons cell for a few projects at a time, and each answer is kept as if the read had
 * been made (sharedReads.ts), so the services that follow read it without a call. Private
 * spaces (their own clones), guests, and a server without `glance` read as before.
 */
import { decode } from '@msgpack/msgpack';

import { callCell } from './connection.ts';
import { commonsCell, projectCell } from './cells.ts';
import { primer } from './sharedReads.ts';
import { spaceOf } from './spaces.ts';
import type { ActionHash, CellId } from './index.ts';

/** `[zome, fn]` reads with no input of their own, as `project.glance` allows. */
export type GlanceRead = readonly [string, string];

interface Glanced {
  space: ActionHash;
  zome: string;
  func: string;
  ok: Uint8Array | null;
  error: string | null;
}

/** Spaces per call: each runs all its reads in turn, and a call must end within a minute. */
const PER_CALL = 3;
/** The server doesn't have `glance` yet (an older coordinator): stop asking until reload. */
let unsupported = false;

const keyOf = (cell: CellId) => `${cell[0].join('.')}/${cell[1].join('.')}`;

/**
 * Run `task` for each of `seeds`, a few at a time through `gate` (the background queue),
 * having read `reads` for those few in one call first. Each batch uses its answers at once,
 * so they can't go stale waiting for the others. A glance that fails changes nothing: the
 * task's own reads go to the server. Answers come back in the order of `seeds`.
 */
export async function glanceEach<R>(
  seeds: string[],
  reads: readonly GlanceRead[],
  gate: <T>(task: () => Promise<T>) => Promise<T>,
  task: (seed: string) => Promise<R>,
): Promise<PromiseSettledResult<R>[]> {
  const batches: string[][] = [];
  for (let i = 0; i < seeds.length; i += PER_CALL) batches.push(seeds.slice(i, i + PER_CALL));
  const settled = await Promise.all(
    batches.map((batch) =>
      gate(async () => {
        await glance(batch, reads).catch(() => undefined);
        return Promise.allSettled(batch.map(task));
      }),
    ),
  );
  return settled.flat();
}

async function glance(seeds: string[], reads: readonly GlanceRead[]): Promise<void> {
  if (unsupported) return;
  const cells = await Promise.all(seeds.map((s) => projectCell(s, 'Project').catch(() => null)));
  const spaces = cells.flatMap((c) => (c && spaceOf(c)) ?? []);
  if (spaces.length === 0) return;
  const commons = await commonsCell();
  const prime = primer(keyOf(commons));
  try {
    const answers = await callCell<Glanced[]>(commons, 'project', 'glance', { spaces, reads });
    for (const a of answers) {
      if (a.ok) prime(`${a.zome}.${a.func}`, { space: a.space, input: null }, decode(a.ok));
    }
  } catch (error) {
    if (/zome function that doesn't exist/.test(String(error))) unsupported = true;
    throw error;
  }
}
