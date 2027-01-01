/**
 * Calls in the Linux app (ADR 0212): its WebKit has none, so the app brings Google's engine, the one
 * browsers use, as a program beside it (services/call_engine, native/src/call_engine.rs). Here it looks like the browser's
 * `RTCPeerConnection`, as far as a call needs it, so that nothing else has to know. The sound stays in the
 * app: the page never gets the microphone, nor what the other person says.
 */
interface AppWindow {
  __TAURI_INTERNALS__?: { invoke<T>(command: string, args: Record<string, unknown>): Promise<T> };
}

type Happening = {
  candidate?: RTCIceCandidateInit;
  ice?: RTCIceConnectionState;
  connection?: RTCPeerConnectionState;
} | null;

type Description = { type: RTCSdpType; sdp: string; toJSON(): RTCSessionDescriptionInit };

const described = (type: RTCSdpType, sdp: string): Description => ({
  type,
  sdp,
  toJSON: () => ({ type, sdp }),
});

const ask = <T>(id: number, what: Record<string, unknown>): Promise<T> => {
  const app = (window as AppWindow).__TAURI_INTERNALS__;
  if (!app) return Promise.reject(new Error('Not running in the app.'));
  return app.invoke<T>('call_engine', { id, ask: what });
};

const servers = ({ iceServers = [], iceTransportPolicy }: RTCConfiguration) => ({
  servers: iceServers,
  relayOnly: iceTransportPolicy === 'relay',
});

export class EnginePeer {
  /** How `domain/calls.ts` knows it from a browser's. */
  static readonly ownEngine = true;
  iceConnectionState: RTCIceConnectionState = 'new';
  connectionState: RTCPeerConnectionState = 'new';
  localDescription: Description | null = null;
  onicecandidate: ((event: { candidate: unknown }) => void) | null = null;
  oniceconnectionstatechange: (() => void) | null = null;
  onconnectionstatechange: (() => void) | null = null;
  /** Never called: the app plays the other person's voice itself. */
  ontrack: unknown = null;
  private readonly id: Promise<number>;
  /** One after the other, as a browser does them. */
  private last: Promise<unknown>;
  private theirOffer = false;
  private closed = false;

  constructor(private config: RTCConfiguration = {}) {
    this.id = ask<number>(0, { do: 'open', ...servers(config) });
    this.last = this.id.catch(() => undefined);
    void this.listen().catch(() => this.gone());
  }

  private do<T>(what: Record<string, unknown>): Promise<T> {
    const turn = this.last.then(async () => ask<T>(await this.id, what));
    this.last = turn.catch(() => undefined);
    return turn;
  }

  private async listen(): Promise<void> {
    const id = await this.id;
    while (!this.closed) {
      const happened = await ask<Happening>(id, { do: 'next' });
      if (!happened || this.closed) return;
      if (happened.candidate) this.found(happened.candidate);
      if (happened.ice) {
        this.iceConnectionState = happened.ice;
        this.oniceconnectionstatechange?.();
      }
      if (happened.connection) {
        this.connectionState = happened.connection;
        this.onconnectionstatechange?.();
      }
    }
  }

  /** The engine stopped, or never started: the call hears it as a browser's that failed. */
  private gone(): void {
    if (this.closed) return;
    this.iceConnectionState = this.connectionState = 'failed';
    this.oniceconnectionstatechange?.();
    this.onconnectionstatechange?.();
  }

  private found(candidate: RTCIceCandidateInit): void {
    this.onicecandidate?.({ candidate: { ...candidate, toJSON: () => candidate } });
  }

  /** The computer's microphone for this call, with a switch for it in place of the sound itself. */
  async microphone(): Promise<MediaStream> {
    await this.do({ do: 'microphone' });
    const mute = (on: boolean): void => void this.do({ do: 'mute', on }).catch(() => undefined);
    const track = {
      set enabled(on: boolean) {
        mute(!on);
      },
      stop: () => undefined, // It closes with the call.
    };
    const tracks = (): unknown[] => [track];
    return { getTracks: tracks, getAudioTracks: tracks } as unknown as MediaStream;
  }

  /** It is in the call already, see `microphone`. */
  addTrack(): void {
    return undefined;
  }

  createDataChannel(): void {
    void this.do({ do: 'channel' }).catch(() => undefined);
  }

  async createOffer({ iceRestart = false }: RTCOfferOptions = {}): Promise<Description> {
    return described('offer', await this.do<string>({ do: 'offer', restart: iceRestart }));
  }

  async createAnswer(): Promise<Description> {
    return described('answer', await this.do<string>({ do: 'answer' }));
  }

  async setLocalDescription(given?: RTCSessionDescriptionInit): Promise<void> {
    const own = given ?? (await (this.theirOffer ? this.createAnswer() : this.createOffer()));
    const { type = 'offer', sdp = '' } = own;
    await this.do({ do: 'local', kind: type, sdp });
    this.localDescription = described(type, sdp);
  }

  async setRemoteDescription({ type, sdp = '' }: RTCSessionDescriptionInit): Promise<void> {
    await this.do({ do: 'remote', kind: type, sdp });
    this.theirOffer = type === 'offer';
  }

  addIceCandidate({ candidate, sdpMid, sdpMLineIndex }: RTCIceCandidateInit): Promise<void> {
    return this.do({ do: 'candidate', candidate, sdpMid, sdpMLineIndex });
  }

  getConfiguration(): RTCConfiguration {
    return this.config;
  }

  setConfiguration(config: RTCConfiguration): void {
    this.config = config;
    void this.do({ do: 'configure', ...servers(config) }).catch(() => undefined);
  }

  /** Only the pairs of addresses, which is what a call's record looks at. */
  getStats(): Promise<Record<string, unknown>[]> {
    return this.do({ do: 'pairs' });
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.iceConnectionState = this.connectionState = 'closed';
    // Not after what is still under way: it may hang, and the microphone must close now.
    void this.id.then((id) => ask(id, { do: 'close' })).catch(() => undefined);
  }
}

/** In the Linux app: from here on the page can call. Anywhere else nothing changes. */
export function bringCallEngine(): void {
  if (typeof window === 'undefined' || 'RTCPeerConnection' in globalThis) return;
  const linux = /Linux/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent);
  if (linux && (window as AppWindow).__TAURI_INTERNALS__)
    Object.assign(globalThis, { RTCPeerConnection: EnginePeer });
}

/** The microphone for `peer`'s call. */
export function callMicrophone(peer: RTCPeerConnection): Promise<MediaStream> {
  if (peer instanceof EnginePeer) return peer.microphone();
  return navigator.mediaDevices.getUserMedia({ audio: true, video: false });
}
