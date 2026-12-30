import { encodeHashToBase64 } from '@holochain/client';
import sodium from 'libsodium-wrappers';

import { callZome } from './connection.ts';
import { allGateways } from './nodes.ts';

/** A node that has none answers at once; one that doesn't answer isn't worth a silent call. */
const WAIT_MS = 4_000;

/**
 * A pass for this call at a node that passes sound on (ADR 0201), as a browser's ICE server; null when
 * none does. Both people ask with the same call id, which is what lets the two of them meet there.
 */
export async function callRelay(callId: string): Promise<RTCIceServer | null> {
  for (const gateway of allGateways()) {
    try {
      const answer = await fetch(new URL('/call/relay', gateway), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ call: callId }),
        signal: AbortSignal.timeout(WAIT_MS),
      });
      if (answer.ok) return (await answer.json()) as RTCIceServer;
    } catch {
      /* The next one. */
    }
  }
  return null;
}

interface RelayView {
  agent: Uint8Array;
  standing: string;
  founding: boolean;
}

/** What each relay says it does now, by its agent's key. Anyone can write one: see domain/relayNotes.ts. */
export async function relayNotes(): Promise<{ agent: string; note: string }[]> {
  const notes = await callZome<{ author: Uint8Array; note: string }[]>(
    'directory',
    'health',
    'list_relay_notes',
    null,
  );
  return notes.map(({ author, note }) => ({ agent: encodeHashToBase64(author), note }));
}

/** The relays members vote on, as this person's own node reads the votes, and their notes. */
export async function votedRelays(): Promise<{
  voted: { agent: string; standing: string; founding: boolean }[];
  notes: { agent: string; note: string }[];
}> {
  const [all, notes] = await Promise.all([
    callZome<RelayView[]>('directory', 'relays', 'list_relays', null),
    relayNotes(),
  ]);
  const voted = all.map((r) => ({
    agent: encodeHashToBase64(r.agent),
    standing: r.standing,
    founding: r.founding,
  }));
  return { voted, notes };
}

/**
 * This phone's own pass for `room` at the relay whose key is `key` (ADR 0209): a password in a box
 * that only that relay can open. Nobody is asked for it, so the relay isn't told whose phone it is.
 */
export async function writePass(
  key: string,
  room: string,
): Promise<{ username: string; credential: string }> {
  await sodium.ready;
  const { base64_variants } = sodium;
  const credential = sodium.to_hex(sodium.randombytes_buf(16));
  const box = sodium.crypto_box_seal(credential, sodium.from_base64(key, base64_variants.ORIGINAL));
  return {
    username: `own:${room}:${sodium.to_base64(box, base64_variants.ORIGINAL)}`,
    credential,
  };
}
