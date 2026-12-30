// Push relays (ADR 0150): the always-on nodes that wake closed apps, approved by the network's
// vote like holding bodies. The same vote lets them pass calls on (ADR 0209). This lists them with
// the vote and what they do now, and (desktop only) lets this computer apply, save the relay keys its
// operator was given, and pass calls on.
import type { Standing } from '#lib/domain/holding.ts';
import { readNote } from '#lib/domain/relayNotes.ts';
import { relayNotes } from '#lib/holo/callRelay.ts';
import { callZome, hashToString, stringToHash, type ActionHash } from '#lib/holo/index.ts';

export {
  applyPushRelay,
  callRelayState,
  setCallRelay,
  pushRelayState,
  setPushRelayKeys,
  type CallRelayState,
  type PushRelayState,
} from '#lib/holo/index.ts';

export type RelayMark = 'support' | 'oppose' | 'neutral';

export interface PushRelay {
  id: string;
  name: string;
  area: string;
  standing: Standing;
  support: number;
  oppose: number;
  myMark: 'support' | 'oppose' | null;
  /** The seed: the first relay, approved from the start. */
  founding: boolean;
  /** What it says it does now; neither for one that hasn't said so lately. */
  wakes: boolean;
  calls: boolean;
}

interface Wire {
  id: ActionHash;
  agent: Uint8Array;
  relay: { name: string; area: string };
  standing: Standing;
  support: number;
  oppose: number;
  my_mark: 'support' | 'oppose' | null;
  founding: boolean;
}

/** Every relay that applied, approved ones first. */
export async function pushRelays(): Promise<PushRelay[]> {
  const [wire, notes] = await Promise.all([
    callZome<Wire[]>('directory', 'relays', 'list_relays', null),
    // A seed or an app from before this has no notes; the vote shows all the same.
    relayNotes().catch(() => []),
  ]);
  const jobs = (agent: string) => readNote(notes.find((n) => n.agent === agent)?.note ?? '');
  const rank = (r: PushRelay) => (r.founding ? 0 : r.standing === 'approved' ? 1 : 2);
  return wire
    .map((w) => ({
      id: hashToString(w.id),
      name: w.relay.name,
      area: w.relay.area,
      standing: w.standing,
      support: w.support,
      oppose: w.oppose,
      myMark: w.my_mark,
      founding: w.founding,
      wakes: jobs(hashToString(w.agent))?.wakes ?? false,
      calls: jobs(hashToString(w.agent))?.calls ?? false,
    }))
    .sort((a, b) => rank(a) - rank(b));
}

export async function markPushRelay(id: string, mark: RelayMark): Promise<void> {
  await callZome('directory', 'relays', 'mark_relay', { relay: stringToHash(id), mark });
}
