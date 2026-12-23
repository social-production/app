import { callWhileOpening, sessionHere } from './connection.ts';
import { importLetterboxHere } from './device.ts';
import { gatewayApi } from './gateway.ts';
import { inNativeApp } from './nodes.ts';

/**
 * The letterbox a person's devices share (ADR 0175): what is sealed to it opens on all of them.
 * Its key comes from the words, or from another device that hands it over. A new one starts when a
 * device is taken away (`turn`).
 */
const FIRST_TURN = 1;

/** As `account::letterbox_seed` (services/account) makes it. */
async function seedFor(words: Uint8Array, turn: number): Promise<Uint8Array> {
  const label = new TextEncoder().encode('sp-letterbox-seed/1');
  const bytes = new Uint8Array(label.length + words.length + 4);
  bytes.set(label);
  bytes.set(words, label.length);
  new DataView(bytes.buffer).setUint32(label.length + words.length, turn);
  return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
}

async function importSeed(seed: Uint8Array): Promise<void> {
  if (inNativeApp()) return importLetterboxHere(seed);
  const session = sessionHere();
  if (!session) throw new Error('Not signed in.');
  await gatewayApi.letterbox(session.gateway, {
    signingKey: Array.from(session.signingKey),
    deviceSecret: Array.from(session.deviceSecret),
    seed: Array.from(seed),
  });
}

/** Keep each key, and note what it is made from, for the devices this one adds later. */
async function keepSeeds(seeds: [number, Uint8Array][]): Promise<void> {
  for (const [turn, seed] of seeds) {
    await importSeed(seed);
    await callWhileOpening('health', 'keep_letterbox', [turn, seed]);
  }
}

/** The keys another device handed over with its approval. */
export async function takeLetterbox(handed: number[]): Promise<void> {
  if (!handed.length) return;
  await keepSeeds(
    await callWhileOpening<[number, Uint8Array][]>(
      'health',
      'open_letterbox',
      new Uint8Array(handed),
    ),
  );
}

/** After opening with the words: every letterbox they have made so far. */
export async function letterboxFromWords(words: Uint8Array): Promise<void> {
  const named = await callWhileOpening<{ turn: number }[]>('health', 'my_letterboxes', null);
  const turns = new Set([FIRST_TURN, ...named.map((l) => l.turn)]);
  const seeds = [...turns].map(async (turn): Promise<[number, Uint8Array]> => {
    return [turn, await seedFor(words, turn)];
  });
  await keepSeeds(await Promise.all(seeds));
}

/** Keys the person's other devices left for this one since a device was taken away. */
export async function letterboxDue(): Promise<void> {
  await keepSeeds(await callWhileOpening<[number, Uint8Array][]>('health', 'letterbox_due', null));
}
