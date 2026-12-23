import { CellType, decodeHashFromBase64, encodeHashToBase64, type CellId } from '@holochain/client';

import { callCell, callZome, connection, personHere, sessionHere, signOut } from './connection.ts';
import { signRemovalHere } from './device.ts';
import { gatewayApi, type BrowserView, type RemovalBody } from './gateway.ts';
import { letterboxDue } from './letterbox.ts';
import { inNativeApp } from './nodes.ts';
import { phraseToSeed } from './phrase.ts';

/** One of the person's devices in the network (ADR 0175). */
export interface NetworkDevice {
  key: string;
  name: string;
  /** Microseconds; null until it has said so. */
  seen: number | null;
  this: boolean;
  /** The devices it was let in through. */
  via: string[];
}

export async function networkDevices(): Promise<NetworkDevice[]> {
  const found = await callZome<
    { key: Uint8Array; name: string; seen: number | null; this: boolean; via: Uint8Array[] }[]
  >('directory', 'health', 'my_devices');
  return found.map((d) => ({
    ...d,
    key: encodeHashToBase64(d.key),
    via: d.via.map(encodeHashToBase64),
  }));
}

function browserHere(): { signingKey: number[]; deviceSecret: number[] } & { gateway: string } {
  const session = sessionHere();
  if (!session) throw new Error('Not signed in.');
  return {
    gateway: session.gateway,
    signingKey: Array.from(session.signingKey),
    deviceSecret: Array.from(session.deviceSecret),
  };
}

/** The browsers signed in to this account on this website; none from the app. */
export async function browsers(): Promise<BrowserView[]> {
  if (inNativeApp()) return [];
  const { gateway, ...who } = browserHere();
  return gatewayApi.browsers(gateway, who);
}

/** Sign another browser out, which takes the words. */
export async function removeBrowser(browser: string, words: string[]): Promise<void> {
  const { gateway, ...who } = browserHere();
  const seed = Array.from(phraseToSeed(words));
  await gatewayApi.forgetBrowser(gateway, { ...who, browser, seed });
}

/** The words belong to another account. */
export class WrongWordsError extends Error {}

interface Letterbox {
  key: Uint8Array;
  turn: number;
  signature: Uint8Array;
}

/**
 * Take a device away, signed with the words. `keep` stays: every other device, less any the
 * removed one added that should go with it. The rest share a new letterbox, whose key each finds
 * waiting when it is next open.
 */
export async function removeDevice(device: string, keep: string[], words: string[]): Promise<void> {
  const named = await callZome<Letterbox[]>('directory', 'health', 'my_letterboxes');
  const body: RemovalBody = {
    seed: Array.from(phraseToSeed(words)),
    device,
    at: Date.now() * 1000,
    keep,
    turn: Math.max(1, ...named.map((l) => l.turn)) + 1,
  };
  const signed = inNativeApp()
    ? await signRemovalHere(body)
    : await gatewayApi.signRemoval(browserHere().gateway, body);
  if (signed.person !== personHere()) throw new WrongWordsError();
  const { seed, ...next } = signed.letterbox;
  const letterbox = {
    key: new Uint8Array(next.key),
    turn: next.turn,
    signature: new Uint8Array(next.signature),
  };
  const kept = keep.map(decodeHashFromBase64);
  await callZome('directory', 'health', 'remove_device', {
    device: decodeHashFromBase64(device),
    at: body.at,
    keep: kept,
    signature: new Uint8Array(signed.signature),
  });
  await callZome('directory', 'health', 'turn_letterbox', {
    letterbox,
    seed: new Uint8Array(seed),
    keep: kept,
  });
  await letterboxDue();
  await spreadRemovals();
}

/** Every network this account is in, the directory left out. */
async function otherCells(): Promise<CellId[]> {
  const { ws } = await connection();
  const info = await ws.appInfo();
  return ['project', 'conversation'].flatMap((role) =>
    (info?.cell_info[role] ?? []).flatMap((c) =>
      c.type === CellType.Provisioned || (c.type === CellType.Cloned && c.value.enabled)
        ? [c.value.cell_id]
        : [],
    ),
  );
}

interface Removal {
  device: Uint8Array;
  at: number;
  keep: Uint8Array[];
  signature: Uint8Array;
}

/** Each network keeps its own list of removals: write down there what the directory has. */
async function spreadRemovals(): Promise<void> {
  const removals = await callZome<Removal[]>('directory', 'health', 'my_removals');
  if (!removals.length) return;
  const named = await callZome<Letterbox[]>('directory', 'health', 'my_letterboxes');
  const newest = named.at(-1);
  for (const cell of await otherCells()) {
    try {
      const known = await callCell<Removal[]>(cell, 'health', 'my_removals');
      const done = new Set(known.map((r) => encodeHashToBase64(r.device)));
      for (const removal of removals) {
        if (!done.has(encodeHashToBase64(removal.device)))
          await callCell(cell, 'health', 'remove_device', removal);
      }
      if (newest)
        await callCell(cell, 'health', 'turn_letterbox', {
          letterbox: newest,
          seed: null,
          keep: [],
        });
    } catch (e) {
      // One chat that can't be reached must not stop the rest; the next start tries again.
      console.warn('removal not written down in one network:', e);
    }
  }
}

/**
 * Once per start: whether this device was taken away (it then signs itself out), its name and last
 * use for the list, the letterbox keys left for it, and removals its other networks lack.
 */
export async function settleDevice(name: string, removed: () => void): Promise<void> {
  if (await callZome<boolean>('directory', 'health', 'removed_here')) {
    removed();
    await signOut(true);
    return;
  }
  await letterboxDue();
  await callZome('directory', 'health', 'note_device', name);
  await findDevices();
  await spreadRemovals();
}

/** Learn of devices added since last time, in each network: calls then use what is known. */
async function findDevices(): Promise<void> {
  const me = decodeHashFromBase64(personHere());
  await callZome('directory', 'health', 'devices_of', me);
  for (const cell of await otherCells())
    await callCell(cell, 'health', 'devices_of', me).catch(() => undefined);
}
