/**
 * What a call says to closed apps (ADR 0181): notices of these kinds, each with a link naming the
 * chat and the call. `Calls.kt` (Android) and `static/sw-calls.js` (browsers) read the same.
 */
export type CallNoticeKind =
  /** Ring. */
  | 'call'
  /** The caller gave up: stop ringing and leave a missed call. */
  | 'missed-call'
  /** Answered or declined on one device: the others stop ringing and say nothing. */
  | 'call-over';

const KINDS: readonly string[] = ['call', 'missed-call', 'call-over'] satisfies CallNoticeKind[];

export const isCallNotice = (kind: string): kind is CallNoticeKind => KINDS.includes(kind);

/** Opens the chat; whatever is open there then rings as soon as the caller's invite arrives. */
export const callLink = (chat: string, callId: string): string =>
  `/messages?conversation=${encodeURIComponent(chat)}&call=${encodeURIComponent(callId)}`;

/** The chat a call's link names. */
export function chatOfLink(link: string): string | null {
  return new URLSearchParams(link.split('?')[1] ?? '').get('conversation');
}

/** Someone who may ring a closed app: the other person of one of your direct chats. */
export interface Caller {
  chat: string;
  person: string;
  name: string;
  /** Their picture, small, as a data address (services/callFaces.ts). */
  face?: string;
}

/** What a device keeps so it can judge a push by itself, with the network out of reach. */
export interface CallerList {
  callers: Caller[];
  /** People you blocked, and the devices known to be theirs. */
  blocked: string[];
}

/** The people who may ring you: everyone in a direct chat with you, except those you blocked. */
export function callersFrom(direct: Caller[], blocked: ReadonlySet<string>): Caller[] {
  return direct.filter((c) => !blocked.has(c.person));
}
