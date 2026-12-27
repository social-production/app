import type { BlockRow } from '#lib/domain/blocks.ts';
import { callZome, hashToString, stringToHash, type AgentPubKey } from '#lib/holo/index.ts';

/**
 * Blocking (ADR 0133): a private list on your own directory chain. Every screen that folds a
 * blocked person's content away reads `blockedSet()`, cached until you block or unblock.
 */

const identity = <T>(fn: string, payload?: unknown) =>
  callZome<T>('directory', 'identity', fn, payload);

interface BlockWire {
  agent: AgentPubKey;
  at: number;
}

let cached: Promise<Map<string, number>> | null = null;
let readAt = 0;
/** A block made on another of your devices counts here within this long. */
const STALE_MS = 5 * 60_000;
const listeners = new Set<() => void>();

/** Hear when you block or unblock someone on this device. */
export function onBlocksChanged(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function changed(): void {
  cached = null;
  for (const listener of listeners) listener();
}

export async function myBlocks(): Promise<BlockRow[]> {
  const rows = await identity<BlockWire[]>('my_blocks', null);
  return rows.map((r) => ({ agent: hashToString(r.agent), at: Math.floor(r.at / 1000) }));
}

/** The list, or an error if it can't be read: for where an empty list would let someone in. */
function blocksNow(): Promise<Map<string, number>> {
  if (cached && Date.now() - readAt < STALE_MS) return cached;
  const older = cached;
  const reading = myBlocks().then((rows) => new Map(rows.map((r) => [r.agent, r.at])));
  const kept = older ? reading.catch(() => older) : reading;
  cached = kept;
  readAt = Date.now();
  // A failed read isn't kept, or the blocks would stay off until the next start.
  kept.catch(() => {
    if (cached === kept) cached = null;
  });
  return kept;
}

/** Who you've blocked, and since when; empty if the list can't be read (signed out). */
export function blockedSince(): Promise<Map<string, number>> {
  return blocksNow().catch(() => new Map<string, number>());
}

/** Whether you blocked `agent`; fails if that can't be told now. */
export async function isBlocked(agent: string): Promise<boolean> {
  return (await blocksNow()).has(agent);
}

/** Everyone you blocked; fails if that can't be told now. */
export async function blockedNow(): Promise<string[]> {
  return [...(await blocksNow()).keys()];
}

export async function blockedSet(): Promise<Set<string>> {
  return new Set((await blockedSince()).keys());
}

export async function blockPerson(agent: string): Promise<void> {
  await identity('block', stringToHash(agent));
  changed();
}

export async function unblockPerson(agent: string): Promise<void> {
  await identity('unblock', stringToHash(agent));
  changed();
}
