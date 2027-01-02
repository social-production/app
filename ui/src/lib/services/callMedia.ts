/**
 * Device audio for a one-to-one call, ported from web/src/lib/calls/media.ts (ADR 0050).
 * The native app's WebView uses these same APIs (on Linux the app's own, `#lib/holo/callEngine.ts`),
 * except for picking the loudspeaker (`#lib/holo/callSound.ts`).
 */
import { atDoor, guesses, likelyAfter, ownSocket } from '#lib/domain/callPorts.ts';
import { ownEngine } from '#lib/domain/calls.ts';
import { phonePicksSpeaker, phoneSoundDone, phoneSpeaker } from '#lib/holo/index.ts';
import { closeCallDoors, openCallDoors } from '#lib/holo/callDoors.ts';
import { callMicrophone } from '#lib/holo/callEngine.ts';

import { onHungUp } from './callEnd.ts';
import { PathRecorder } from './callPathRecord.ts';

export type IceCandidateHandler = (candidate: RTCIceCandidateInit) => void;
/** The audio path: `failed` once ICE gives up (no route between the two networks), `ok` once it is
 * (re)connected, `over` when the other side has hung up. */
export type AudioPathHandler = (state: 'ok' | 'failed' | 'over') => void;

export interface CallMedia {
  startLocalAudio(): Promise<void>;
  /** A `round` after the first looks for a new path in the same call (an ICE restart). */
  createOffer(round?: number): Promise<RTCSessionDescriptionInit>;
  acceptOffer(offer: RTCSessionDescriptionInit, round?: number): Promise<RTCSessionDescriptionInit>;
  acceptAnswer(answer: RTCSessionDescriptionInit): Promise<void>;
  addIceCandidate(candidate: RTCIceCandidateInit): Promise<void>;
  /** From the next try on, also through this relay, and no other (ADR 0201, 0209). */
  useRelay(relay: RTCIceServer): void;
  /** This side's candidates for the present try, to say again (ADR 0200). */
  localCandidates(): RTCIceCandidateInit[];
  /** For the record of why there was no path (ADR 0200): look during a try, keep when it fails. */
  look(): void;
  keep(): Promise<void>;
  setMuted(muted: boolean): void;
  /** Route the other person's voice to the loudspeaker (true) or the default output. */
  setSpeaker(on: boolean): Promise<boolean>;
  stop(): void;
}

/**
 * Browsers only let a page pick the audio output where `setSinkId` exists (Chrome, Edge,
 * Android Chrome). The Android app does it for its page. Safari on iPhone does neither.
 */
export function canSelectAudioOutput(): boolean {
  if (phonePicksSpeaker()) return true;
  if (ownEngine()) return false; // Its sound isn't the page's.
  return (
    typeof window !== 'undefined' &&
    typeof HTMLMediaElement !== 'undefined' &&
    'setSinkId' in HTMLMediaElement.prototype &&
    typeof navigator.mediaDevices?.enumerateDevices === 'function'
  );
}

const list = (value: unknown): string[] =>
  String(value ?? '')
    .split(',')
    .map((url) => url.trim())
    .filter(Boolean);

/** web's VITE_CALL_* settings: STUN (Google's by default) and optional TURN relays (`relays`: whether this
 * device's calls may use any). */
export function configuredIceServers(relays = true): RTCIceServer[] {
  const env = import.meta.env;
  const stun = list(env.VITE_CALL_STUN_URLS);
  const servers: RTCIceServer[] = (stun.length ? stun : ['stun:stun.l.google.com:19302']).map(
    (urls) => ({ urls }),
  );
  const username = String(env.VITE_CALL_TURN_USERNAME ?? '').trim();
  const credential = String(env.VITE_CALL_TURN_CREDENTIAL ?? '').trim();
  for (const urls of relays ? list(env.VITE_CALL_TURN_URLS) : []) {
    servers.push({
      urls,
      ...(username ? { username } : {}),
      ...(credential ? { credential } : {}),
    });
  }
  return servers;
}

class PeerAudio implements CallMedia {
  private readonly peer: RTCPeerConnection;
  private readonly remoteAudio = new Audio();
  private localStream: MediaStream | null = null;
  private remoteDescriptionSet = false;
  private readonly pendingCandidates: RTCIceCandidateInit[] = [];
  private mine: RTCIceCandidateInit[] = [];
  /** Theirs, by their text: what is said again is added once. */
  private theirs = new Map<string, RTCIceCandidateInit>();
  private steps: number[] = [];
  private readonly recorder: PathRecorder;
  private stopped = false;
  private deaf: (() => void) | null = null;
  /** The next try is the first through a relay. */
  private relayNew = false;
  /** The Android app: what the Speaker button says. */
  private loud = false;

  constructor(
    private readonly iceServers: RTCIceServer[],
    onIceCandidate: IceCandidateHandler,
    onPath?: AudioPathHandler,
  ) {
    this.peer = new RTCPeerConnection({ iceServers });
    this.recorder = new PathRecorder(this.peer);
    this.remoteAudio.autoplay = true;
    this.remoteAudio.setAttribute('playsinline', '');
    // In the page, not detached: some phone browsers only play an element that is.
    this.remoteAudio.hidden = true;
    document.body.append(this.remoteAudio);
    // Both states: where no route was ever found, Chrome's ICE state can stay "disconnected" while
    // only the whole connection says "failed" (27 Dec 2026: a silent call that kept counting).
    const look = (): void => {
      const ice = this.peer.iceConnectionState;
      if (ice === 'failed' || this.peer.connectionState === 'failed') onPath?.('failed');
      else if (ice === 'connected' || ice === 'completed') {
        // The page's own sound starts here and may move to the loudspeaker: put it back.
        if (phonePicksSpeaker()) phoneSpeaker(this.loud);
        this.deaf ??= onHungUp(this.peer, () => onPath?.('over'));
        onPath?.('ok');
      }
    };
    this.peer.oniceconnectionstatechange = look;
    this.peer.onconnectionstatechange = look;
    const offer = (candidates: RTCIceCandidateInit[]): void => {
      const [first] = candidates;
      if (this.stopped || !first) return;
      this.mine.push(...candidates);
      // One signal for all of them: it carries `localCandidates()`.
      onIceCandidate(first);
    };
    this.peer.onicecandidate = (event) => {
      if (this.stopped || !event.candidate) return;
      const candidate = event.candidate.toJSON();
      offer([candidate, ...likelyAfter(candidate, this.steps)]);
      const socket = ownSocket(candidate);
      if (!socket) return;
      const { mine } = this;
      void openCallDoors(socket).then(
        // Not for a try or a call that is over by now.
        (doors) => void (this.mine === mine && offer(doors.map((d) => atDoor(candidate, d)))),
        () => undefined,
      );
    };
    this.peer.ontrack = (event) => {
      const [stream] = event.streams;
      if (!stream) return;
      this.remoteAudio.srcObject = stream;
      void this.remoteAudio.play().catch(() => {
        /* Playback is primed during the accept or call gesture. */
      });
    };
  }

  private async flushCandidates(): Promise<void> {
    this.remoteDescriptionSet = true;
    for (const candidate of this.pendingCandidates.splice(0)) {
      // One this browser can't read leaves the others; it must not end the call.
      await this.addNow(candidate).catch(() => undefined);
    }
  }

  async startLocalAudio(): Promise<void> {
    const stream = await callMicrophone(this.peer);
    if (this.stopped) {
      // The call ended while the phone was still asking for the microphone.
      for (const track of stream.getTracks()) track.stop();
      throw new Error('stopped');
    }
    this.localStream = stream;
    if (phonePicksSpeaker()) phoneSpeaker(this.loud);
    for (const track of stream.getTracks()) {
      this.peer.addTrack(track, stream);
    }
    // No remote stream yet: ontrack retries playback.
    void this.remoteAudio.play().catch(() => undefined);
  }

  private newTry(caller: boolean, round: number): void {
    this.mine = [];
    this.theirs = new Map();
    // Beside a hundred guessed ways, the relay waited seconds for its turn.
    this.steps = this.relayNew ? [] : guesses(caller, round);
    this.relayNew = false;
  }

  async createOffer(round = 0): Promise<RTCSessionDescriptionInit> {
    this.newTry(true, round);
    const offer = await this.peer.createOffer({ iceRestart: round > 0 });
    await this.peer.setLocalDescription(offer);
    return this.peer.localDescription?.toJSON() ?? offer;
  }

  async acceptOffer(
    offer: RTCSessionDescriptionInit,
    round = 0,
  ): Promise<RTCSessionDescriptionInit> {
    this.newTry(false, round);
    await this.peer.setRemoteDescription(offer);
    await this.flushCandidates();
    const answer = await this.peer.createAnswer();
    await this.peer.setLocalDescription(answer);
    return this.peer.localDescription?.toJSON() ?? answer;
  }

  async acceptAnswer(answer: RTCSessionDescriptionInit): Promise<void> {
    await this.peer.setRemoteDescription(answer);
    await this.flushCandidates();
  }

  async addIceCandidate(candidate: RTCIceCandidateInit): Promise<void> {
    if (!this.remoteDescriptionSet) {
      this.pendingCandidates.push(candidate);
      return;
    }
    await this.addNow(candidate);
  }

  private async addNow(candidate: RTCIceCandidateInit): Promise<void> {
    const text = candidate.candidate ?? '';
    if (this.theirs.has(text)) return;
    await this.peer.addIceCandidate(candidate);
    this.theirs.set(text, candidate);
  }

  useRelay(relay: RTCIceServer): void {
    this.relayNew = true;
    const iceServers = [...this.iceServers, relay];
    this.peer.setConfiguration({ ...this.peer.getConfiguration(), iceServers });
  }

  localCandidates(): RTCIceCandidateInit[] {
    return this.mine;
  }

  look(): void {
    void this.recorder.look().catch(() => undefined);
  }

  async keep(): Promise<void> {
    await this.recorder.keep(this.mine, this.theirs.values());
  }

  setMuted(muted: boolean): void {
    for (const track of this.localStream?.getAudioTracks() ?? []) {
      track.enabled = !muted;
    }
  }

  async setSpeaker(on: boolean): Promise<boolean> {
    if (phonePicksSpeaker()) {
      const taken = phoneSpeaker(on);
      // A phone that refuses stays as it was, and so does the button.
      if (taken) this.loud = on;
      return taken;
    }
    if (!canSelectAudioOutput()) return false;
    const sinkable = this.remoteAudio as HTMLAudioElement & {
      setSinkId(id: string): Promise<void>;
    };
    try {
      const outputs = (await navigator.mediaDevices.enumerateDevices()).filter(
        (device) => device.kind === 'audiooutput',
      );
      const speaker = outputs.find((device) => /speaker/i.test(device.label));
      const earpiece = outputs.find((device) => /earpiece|receiver|handset/i.test(device.label));
      const target = on ? (speaker?.deviceId ?? 'default') : (earpiece?.deviceId ?? 'default');
      await sinkable.setSinkId(target);
      return true;
    } catch {
      return false;
    }
  }

  stop(): void {
    this.stopped = true;
    this.deaf?.();
    closeCallDoors();
    this.peer.onicecandidate = null;
    this.peer.ontrack = null;
    this.peer.oniceconnectionstatechange = null;
    this.peer.onconnectionstatechange = null;
    for (const track of this.localStream?.getTracks() ?? []) {
      track.stop();
    }
    this.localStream = null;
    this.remoteAudio.srcObject = null;
    this.remoteAudio.remove();
    this.peer.close();
    phoneSoundDone();
  }
}

export function createCallMedia(
  iceServers: RTCIceServer[],
  onIceCandidate: IceCandidateHandler,
  onPath?: AudioPathHandler,
): CallMedia {
  return new PeerAudio(iceServers, onIceCandidate, onPath);
}
