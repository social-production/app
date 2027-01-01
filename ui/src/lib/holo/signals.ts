import { CellType, decodeHashFromBase64, encodeHashToBase64, type CellId } from '@holochain/client';

import { callZome, connection } from './connection.ts';
import { onDirectSignal } from './incoming.ts';

/**
 * Direct signals through the inbox (the base conversation cell, ADR 0050): the conductor
 * passes them between people's nodes without running a zome or writing to the network,
 * which is what a call's ring, offer, answer and ICE candidates need.
 */

const GRANTED = 'sp.signals.granted.';

async function inboxCell(): Promise<CellId> {
  const { ws } = await connection();
  const cell = (await ws.appInfo())?.cell_info['conversation']?.find(
    (c) => c.type === CellType.Provisioned,
  );
  if (cell?.type !== CellType.Provisioned) throw new Error('No inbox cell.');
  return cell.value.cell_id;
}

/**
 * Let other people's nodes signal this person's inbox. The grant is a private entry on their
 * own chain; once per agent and network on a device is enough (a repeat is harmless). After a
 * network reset the same person starts on a new chain that holds no grant: remembered by person
 * alone, accounts from before 27 Dec 2026 never rang again. Who may ring is checked on arrival
 * (services/calls.ts): only the other person in a direct chat.
 */
export async function acceptSignals(): Promise<void> {
  const cellId = await inboxCell();
  const key = GRANTED + cellId.map(encodeHashToBase64).join('.');
  if (stored(key)) return;
  const { ws } = await connection();
  await ws.grantDirectSignalCapability({
    cell_id: cellId,
    tag: 'calls',
    constraint: { type: 'unrestricted' },
  });
  try {
    localStorage.setItem(key, '1');
  } catch {
    /* Private windows may refuse storage; the grant is simply repeated next time. */
  }
}

function stored(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

/** Send `data` to the inbox on each of one person's devices. Best effort: nothing says whether it arrived. */
export async function sendSignal(to: string, data: Uint8Array): Promise<void> {
  const [dna] = await inboxCell();
  const { ws } = await connection();
  await ws.sendDirectSignal({ dna_hash: dna, agents: await reachNow(to), signal: data });
}

/** A call sends a burst (an offer and each candidate, ADR 0200), and asking a phone's network who
 * someone's devices are can take a second and a half: one answer serves the burst, in its order. */
const REACH_MS = 5_000;
const reached = new Map<string, { at: number; devices: Promise<Uint8Array[]> }>();
function reachNow(person: string): Promise<Uint8Array[]> {
  const known = reached.get(person);
  if (known && Date.now() - known.at < REACH_MS) return known.devices;
  const devices = reachOf(person);
  reached.set(person, { at: Date.now(), devices });
  devices.catch(() => reached.delete(person));
  return devices;
}

function reachOf(person: string): Promise<Uint8Array[]> {
  return callZome('conversation', 'health', 'reach_of', decodeHashFromBase64(person));
}

/** The devices a person's signals and notices come from (ADR 0175). */
export async function devicesOf(person: string): Promise<string[]> {
  return (await reachOf(person)).map(encodeHashToBase64);
}

/** Whose device this is (ADR 0175); asked once for each. */
const people = new Map<string, Promise<string>>();
export function personBehind(device: string): Promise<string> {
  let person = people.get(device);
  if (!person) {
    person = callZome<Uint8Array>(
      'conversation',
      'health',
      'person_of',
      decodeHashFromBase64(device),
    ).then(
      (found) => {
        const who = encodeHashToBase64(found);
        // Its own key also means "not known here yet", as for an app that has only just opened:
        // keeping that would leave every ring from this device unanswered until a restart.
        if (who === device) people.delete(device);
        return who;
      },
      () => {
        people.delete(device);
        return device;
      },
    );
    people.set(device, person);
  }
  return person;
}

/** Signals that reach this person's inbox, with the person who sent them (their device's key is
 * vouched for by Holochain). */
export function onSignal(listener: (from: string, data: Uint8Array) => void): () => void {
  let inboxDna: string | null = null;
  void inboxCell().then(
    ([dna]) => (inboxDna = encodeHashToBase64(dna)),
    () => undefined,
  );
  return onDirectSignal((signal) => {
    if (signal.dna !== inboxDna) return;
    void personBehind(signal.from).then((from) => listener(from, signal.data));
  });
}
