import {
  canCall,
  CALL_PAYLOAD_MAX,
  CALL_SIGNAL_TYPES,
  maySignal,
  type CallChannel,
  type CallEnvelope,
} from '#lib/domain/calls.ts';
import { t } from '#lib/i18n/index.ts';
import { bringCallEngine } from '#lib/holo/callEngine.ts';
import { acceptSignals, onSignal, sendSignal } from '#lib/holo/index.ts';

import { isBlocked } from './blocks.ts';
import { chatSummary, myChats } from './messages.ts';
import { myAgent, namesOf } from './people.ts';

/**
 * web's call socket (`/calls/ws`) as direct signals between the two people's nodes
 * (ADR 0050). web's server checked that both are in the direct chat; here the receiving side
 * does: a signal counts only from the other person in one of your direct chats, and never from
 * someone you blocked (ADR 0181).
 */

// Before anything asks whether this device can call.
bringCallEngine();

/** Direct chat seed → the other person, once confirmed. */
const peers = new Map<string, Promise<string | null>>();
const names = new Map<string, Promise<string>>();
/** The chats in your inbox; read again only when a seed isn't in it yet. */
let inbox: Set<string> | null = null;

async function inMyInbox(seed: string): Promise<boolean> {
  if (inbox?.has(seed)) return true;
  inbox = new Set((await myChats()).map((c) => c.seed));
  return inbox.has(seed);
}

/**
 * The other person in a direct chat. It has to answer within the caller's ring wait, so it
 * reads as little as it can: a chat seed names its creator and kind
 * (`<creator>.<direct|group>.<nonce>`), a direct chat has exactly two people, and the seed is
 * in your inbox only if you are one of them. So in a chat someone else started, the other
 * person is its creator; only in your own does it read the chat's members.
 */
async function findPeer(seed: string): Promise<string | null> {
  const [creator, kind] = seed.split('.');
  if (kind !== 'direct' || !creator || !(await inMyInbox(seed))) return null;
  const me = await myAgent();
  if (creator !== me) return creator;
  const chat = await chatSummary(seed, 0);
  if (chat.kind !== 'direct' || !chat.member) return null;
  const others = chat.members.filter((m) => m !== me);
  return others.length === 1 ? (others[0] ?? null) : null;
}

/** What the chat on screen already knows (the call button's chat), so no lookup is needed. */
export function rememberPeer(seed: string, peer: string): void {
  if (!peers.has(seed)) peers.set(seed, Promise.resolve(peer));
}

/** The other person in a direct chat, or null (not yours, a group, or not found yet). */
export function directPeer(seed: string): Promise<string | null> {
  const cached = peers.get(seed);
  if (cached) return cached;
  const finding = findPeer(seed).catch(() => null);
  peers.set(seed, finding);
  // Only a confirmed peer is kept: an invitation may still be on its way.
  void finding.then((peer) => peer ?? peers.delete(seed));
  return finding;
}

export function nameOf(agent: string): Promise<string> {
  let found = names.get(agent);
  if (!found) {
    found = namesOf([agent]).then((all) => {
      const name = all[agent];
      // One failed read doesn't make them "Someone" for as long as the app is open.
      if (!name) names.delete(agent);
      return name ?? t('Someone');
    });
    names.set(agent, found);
  }
  return found;
}

function parse(data: Uint8Array): CallEnvelope | null {
  if (data.length > CALL_PAYLOAD_MAX * 2) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(new TextDecoder().decode(data));
  } catch {
    return null;
  }
  if (!raw || typeof raw !== 'object') return null;
  const { callId, conversationId, type, payload } = raw as Record<string, unknown>;
  const kind = CALL_SIGNAL_TYPES.find((t) => t === type);
  if (typeof callId !== 'string' || callId.length > 64 || !kind) return null;
  if (typeof conversationId !== 'string') return null;
  const body = payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : {};
  if (JSON.stringify(body).length > CALL_PAYLOAD_MAX) return null;
  return { callId, conversationId, type: kind, payload: body };
}

async function receive(
  from: string,
  data: Uint8Array,
  onEnvelope: (envelope: CallEnvelope) => void,
): Promise<void> {
  const envelope = parse(data);
  if (!envelope) return;
  // If the block list can't be read now this throws: the invite repeats, and is judged then.
  const [peer, blocked] = await Promise.all([directPeer(envelope.conversationId), isBlocked(from)]);
  if (!maySignal(from, peer, blocked)) return;
  onEnvelope({ ...envelope, fromUserId: from, fromUsername: await nameOf(from) });
}

async function deliver(envelope: CallEnvelope): Promise<void> {
  const peer = await directPeer(envelope.conversationId);
  if (!peer) return;
  const { callId, conversationId, type, payload } = envelope;
  const wire = JSON.stringify({ callId, conversationId, type, payload: payload ?? {} });
  await sendSignal(peer, new TextEncoder().encode(wire));
}

/** Start taking calls: grant other nodes the right to signal this inbox, then listen. */
export function openCallChannel(onEnvelope: (envelope: CallEnvelope) => void): CallChannel {
  // A device that can't call doesn't ring: answering there would end the call for the person's phone.
  if (canCall()) void acceptSignals().catch(() => undefined);
  const stop = !canCall()
    ? () => undefined
    : onSignal((from, data) => void receive(from, data, onEnvelope).catch(() => {}));
  return {
    send(envelope) {
      void deliver(envelope).catch(() => undefined);
    },
    close: stop,
  };
}
