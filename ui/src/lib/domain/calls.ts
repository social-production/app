import { t } from '#lib/i18n/index.ts';
/**
 * web's call signalling envelope (web/src/lib/calls/types.ts). Audio never travels in it;
 * here it goes from node to node as a direct signal (ADR 0050).
 */
export type CallSignalType =
  | 'invite'
  /** App-only: the callee's device confirms the ring. web's server knew who was online;
   * a node can't tell whether its person has the app open, so no ack means unavailable. */
  | 'ringing'
  | 'accept'
  | 'reject'
  /** App-only: the caller tells a person's other devices that one of them answered (ADR 0181).
   * `device` in the payload says which; an app that doesn't know this ignores it. */
  | 'taken'
  | 'offer'
  | 'answer'
  | 'ice'
  | 'hangup';

export interface CallEnvelope {
  callId: string;
  /** The direct chat's seed. */
  conversationId: string;
  type: CallSignalType;
  payload?: Record<string, unknown> | null;
  /** Set on arrival from the sender's key; never trusted from the payload. */
  fromUserId?: string;
  fromUsername?: string;
}

/**
 * Whether a signal may do anything here (ADR 0050, 0181): only from the other person of one of
 * your direct chats (`peer`; null if the chat isn't yours), and never from someone you blocked.
 * A caller who is turned away hears nothing back, so for them you are "Not available right now".
 */
export const maySignal = (from: string, peer: string | null, blocked: boolean): boolean =>
  peer !== null && from === peer && !blocked;

export interface CallChannel {
  send(envelope: CallEnvelope): void;
  close(): void;
}

export const CALL_SIGNAL_TYPES: readonly CallSignalType[] = [
  'invite',
  'ringing',
  'accept',
  'reject',
  'taken',
  'offer',
  'answer',
  'ice',
  'hangup',
];

/** web-backend's MAX_PAYLOAD_CHARS: an SDP offer fits easily. */
export const CALL_PAYLOAD_MAX = 65_536;

export type CallPhase =
  'idle' | 'calling' | 'ringing' | 'active' | 'unavailable' | 'busy' | 'declined' | 'ended';

export interface CallView {
  phase: CallPhase;
  callId: string | null;
  conversationId: string | null;
  peerName: string;
  muted: boolean;
  connectedAt: number | null;
  notice: string | null;
  /** A second line under the notice: a setting here that has to do with it. */
  hint: string | null;
  /** What this device saw of a path that failed, in codes (services/callPathRecord.ts). */
  detail: string | null;
  /** True between Accept and audio flowing. */
  connecting: boolean;
  speaker: boolean;
  /** Length of the call that just ended, for the "Call ended" line. */
  lastDurationMs: number | null;
}

/** No call. */
export const idleView: CallView = {
  phase: 'idle',
  callId: null,
  conversationId: null,
  peerName: '',
  muted: false,
  connectedAt: null,
  notice: null,
  hint: null,
  detail: null,
  connecting: false,
  speaker: false,
  lastDurationMs: null,
};

export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/** web's CallHost `statusLine`: the line under the other person's name. */
export function callStatusLine(view: CallView, elapsed: string): string {
  if (view.connecting) return t('Connecting…');
  switch (view.phase) {
    case 'calling':
      return t('Ringing…');
    case 'ringing':
      return t('Incoming voice call');
    case 'active':
      return view.notice ?? elapsed;
    case 'unavailable':
      return t('Not available right now');
    case 'busy':
      return t('On another call');
    case 'declined':
      return t('Call declined');
    default:
      if (view.notice) return view.notice;
      return view.lastDurationMs
        ? `${t('Call ended')} · ${formatElapsed(view.lastDurationMs)}`
        : t('Call ended');
  }
}

/** Linux's WebKit, which the computer app runs in there, has no calls at all (checked with 2.52 and
 * every setting on, 1 Jan 2027), so that app brings its own. Browsers have them. */
export const canCall = (): boolean => typeof RTCPeerConnection !== 'undefined';
/** The app's own engine instead of the browser's (the Linux app, ADR 0212). */
export const ownEngine = (): boolean => canCall() && 'ownEngine' in RTCPeerConnection;
