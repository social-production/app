import { callRelays, type MemberRelay } from '#lib/domain/relayNotes.ts';
import { votedRelays, writePass } from '#lib/holo/callRelay.ts';

/** A pass at the seed, for a call's sound to be passed on (ADR 0201). */
export { callRelay } from '#lib/holo/callRelay.ts';
export type { MemberRelay } from '#lib/domain/relayNotes.ts';

/** Reading them can wait for the network; a call can't. */
const READ_MS = 6_000;
/** A relay that takes longer to answer is no good for talking. */
const ANSWER_MS = 3_000;

const within = <T>(ms: number, otherwise: T, ask: Promise<T>): Promise<T> =>
  Promise.race([
    ask.catch(() => otherwise),
    new Promise<T>((done) => setTimeout(() => done(otherwise), ms)),
  ]);

/** Members' computers that pass calls on now (ADR 0209), as this person's own node knows them. No
 * relay hears of this. */
export const memberRelays = (): Promise<MemberRelay[]> =>
  within(
    READ_MS,
    [],
    votedRelays().then(({ voted, notes }) => callRelays(voted, notes)),
  );

/** `relay` as a browser's ICE server, for the call `room`. */
export async function relayServer(relay: MemberRelay, room: string): Promise<RTCIceServer> {
  return { urls: `turn:${relay.at}?transport=tcp`, ...(await writePass(relay.key, room)) };
}

/** Resolves once `relay` gives this phone a place, as it would in a call. The room is made up, so a
 * relay that isn't chosen never learns which call it was. */
async function answers(relay: MemberRelay, over: AbortSignal): Promise<MemberRelay> {
  const server = await relayServer(relay, crypto.randomUUID());
  over.throwIfAborted();
  const peer = new RTCPeerConnection({ iceServers: [server], iceTransportPolicy: 'relay' });
  over.addEventListener('abort', () => peer.close());
  return new Promise((found, not) => {
    peer.onicecandidate = ({ candidate }) => {
      if (candidate?.candidate.includes(' typ relay')) found(relay);
      else if (!candidate) not(relay); // It looked everywhere: no place there.
    };
    peer.createDataChannel('');
    peer.setLocalDescription().catch(not);
  });
}

/** Whichever of these answers first, tried as a call would use it; null when none does. */
export async function fastestRelay(relays: MemberRelay[]): Promise<MemberRelay | null> {
  if (!relays.length) return null;
  const over = new AbortController();
  const first = Promise.any(relays.map((relay) => answers(relay, over.signal)));
  const best = await within<MemberRelay | null>(ANSWER_MS, null, first);
  over.abort();
  return best;
}
