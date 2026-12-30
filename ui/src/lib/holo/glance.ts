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
import { pageAsksTogether } from './pageReads.ts';
import { readingBehind, wantNow } from './priority.ts';
import { primer, stillKept } from './sharedReads.ts';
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

/** Spaces per call. Most of a space's reads find nothing there and cost no call (ADR 0210). */
const PER_CALL = 6;
/** A server without `glance` turns it off until reload. */
let unsupported = false;
/**
 * Off for background tasks (2026-12-22): on live the bell filled 1 to 12 s sooner without it in
 * each of three paired runs, though it makes far fewer calls (ADR 0163, "Measured on live"). A
 * page being opened uses it: over a hundred reads side by side wait for each other instead.
 */
const FOR_BACKGROUND = false;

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
  /** For the page being opened: at once, and it waits for all of it. */
  page = false,
): Promise<PromiseSettledResult<R>[]> {
  const batches: string[][] = [];
  for (let i = 0; i < seeds.length; i += PER_CALL) batches.push(seeds.slice(i, i + PER_CALL));
  if (page) {
    wantNow(seeds);
    const read = async (batch: string[]) => {
      await pageAsksTogether(() => glance(batch, reads)).catch(() => undefined);
      return Promise.allSettled(batch.map(task));
    };
    return (await Promise.all(batches.map(read))).flat();
  }
  const settled = await Promise.all(
    batches.map((batch) =>
      gate(async () => {
        if (FOR_BACKGROUND) await glance(batch, reads).catch(() => undefined);
        return Promise.allSettled(batch.map((seed) => readingBehind(seed, () => task(seed))));
      }),
    ),
  );
  return settled.flat();
}

/** Reads a glance is out for now, so the bell, chats and rail never ask for the same twice. */
const asking = new Map<string, Promise<void>>();

async function glance(seeds: string[], reads: readonly GlanceRead[]): Promise<void> {
  if (unsupported) return;
  const cells = await Promise.all(seeds.map((s) => projectCell(s, 'Project').catch(() => null)));
  const spaces = cells.flatMap((c) => (c && spaceOf(c)) ?? []);
  if (spaces.length === 0) return;
  const commons = await commonsCell();
  const cellKey = keyOf(commons);
  const waits: Promise<void>[] = [];
  /** Spaces that need the same reads share a call. */
  const needs = new Map<string, { spaces: ActionHash[]; reads: GlanceRead[] }>();
  for (const space of spaces) {
    const missing = reads.filter(([zome, fn]) => {
      const out = asking.get(`${space.join('.')} ${zome}.${fn}`);
      if (out) waits.push(out);
      return !out && !stillKept(cellKey, `${zome}.${fn}`, { space, input: null });
    });
    if (missing.length === 0) continue;
    const need = needs.get(missing.join()) ?? { spaces: [], reads: missing };
    need.spaces.push(space);
    needs.set(missing.join(), need);
  }
  for (const need of needs.values()) {
    const keys = need.spaces.flatMap((s) => need.reads.map((r) => `${s.join('.')} ${r.join('.')}`));
    const call = ask(commons, cellKey, need).finally(() => keys.forEach((k) => asking.delete(k)));
    keys.forEach((k) => asking.set(k, call));
    waits.push(call);
  }
  await Promise.allSettled(waits);
}

async function ask(
  commons: CellId,
  cellKey: string,
  need: { spaces: ActionHash[]; reads: GlanceRead[] },
): Promise<void> {
  const prime = primer(cellKey);
  try {
    const answers = await callCell<Glanced[]>(commons, 'project', 'glance', need);
    for (const a of answers) {
      if (a.ok) prime(`${a.zome}.${a.func}`, { space: a.space, input: null }, decode(a.ok));
    }
  } catch (error) {
    if (/zome function that doesn't exist/.test(String(error))) unsupported = true;
    throw error;
  }
}
