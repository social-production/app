// Push relays (ADR 0150): the always-on nodes that wake closed apps, approved by the network's
// vote like holding bodies. This lists them with the vote, and (desktop only) lets this computer
// apply and save the relay keys its operator was given.
import type { Standing } from '#lib/domain/holding.ts';
import { callZome, hashToString, stringToHash, type ActionHash } from '#lib/holo/index.ts';

export {
  applyPushRelay,
  pushRelayState,
  setPushRelayKeys,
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
}

interface Wire {
  id: ActionHash;
  relay: { name: string; area: string };
  standing: Standing;
  support: number;
  oppose: number;
  my_mark: 'support' | 'oppose' | null;
  founding: boolean;
}

/** Every relay that applied, approved ones first. */
export async function pushRelays(): Promise<PushRelay[]> {
  const wire = await callZome<Wire[]>('directory', 'relays', 'list_relays', null);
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
    }))
    .sort((a, b) => rank(a) - rank(b));
}

export async function markPushRelay(id: string, mark: RelayMark): Promise<void> {
  await callZome('directory', 'relays', 'mark_relay', { relay: stringToHash(id), mark });
}
