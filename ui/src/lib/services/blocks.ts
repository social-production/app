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

export async function myBlocks(): Promise<BlockRow[]> {
  const rows = await identity<BlockWire[]>('my_blocks', null);
  return rows.map((r) => ({ agent: hashToString(r.agent), at: Math.floor(r.at / 1000) }));
}

/** Who you've blocked, and since when; empty if the list can't be read (signed out). */
export function blockedSince(): Promise<Map<string, number>> {
  cached ??= myBlocks().then(
    (rows) => new Map(rows.map((r) => [r.agent, r.at])),
    () => new Map<string, number>(),
  );
  return cached;
}

export async function blockedSet(): Promise<Set<string>> {
  return new Set((await blockedSince()).keys());
}

export async function blockPerson(agent: string): Promise<void> {
  await identity('block', stringToHash(agent));
  cached = null;
}

export async function unblockPerson(agent: string): Promise<void> {
  await identity('unblock', stringToHash(agent));
  cached = null;
}
