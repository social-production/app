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

/** Resolves once `relay` gives this phone a place, as it would in a call. The room is made up, so
 * that this can't get in the way of the call's own. */
async function answers(relay: MemberRelay, over: AbortSignal): Promise<void> {
  const server = await relayServer(relay, crypto.randomUUID());
  over.throwIfAborted();
  const peer = new RTCPeerConnection({ iceServers: [server], iceTransportPolicy: 'relay' });
  over.addEventListener('abort', () => peer.close());
  return new Promise((found, not) => {
    peer.onicecandidate = ({ candidate }) => {
      if (candidate?.candidate.includes(' typ relay')) found();
      else if (!candidate) not(); // It looked everywhere: no place there.
    };
    peer.createDataChannel('');
    peer.setLocalDescription().catch(not);
  });
}

/** Whether `relay` answers now, tried as a call would use it. */
export async function relayAnswers(relay: MemberRelay): Promise<boolean> {
  const over = new AbortController();
  const found = answers(relay, over.signal).then(() => true);
  const works = await within(ANSWER_MS, false, found);
  over.abort();
  return works;
}
