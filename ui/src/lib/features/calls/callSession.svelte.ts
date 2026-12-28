import { t } from '#lib/i18n/index.ts';
import { CallerRing, CONNECT_MS, INVITE_REPEAT_MS, RING_MAX_MS } from '#lib/domain/callTiming.ts';
import { micReady } from './micPrimer.svelte.ts';
import type { CallChannel, CallEnvelope, CallPhase, CallView } from '#lib/domain/calls.ts';
import type { CallLine } from '#lib/domain/chat.ts';
import { configuredIceServers, createCallMedia, type CallMedia } from '#lib/services/callMedia.ts';
import { ringClosedApps, type CallNotices } from '#lib/services/callNotices.ts';
import { openCallChannel, rememberPeer } from '#lib/services/calls.ts';
import { logChatCall } from '#lib/services/messages.ts';

import { CallPath } from './callPath.ts';
import { handleEnvelope } from './callSignals.ts';

/** web/src/lib/calls/session.ts: one direct call at a time, signalled node to node (ADR 0050). */

const idleView: CallView = {
  phase: 'idle',
  callId: null,
  conversationId: null,
  peerName: '',
  muted: false,
  connectedAt: null,
  notice: null,
  connecting: false,
  speaker: false,
  lastDurationMs: null,
};

export const isLive = (phase: CallPhase): boolean =>
  phase === 'calling' || phase === 'ringing' || phase === 'active';

export class CallSession {
  view = $state<CallView>({ ...idleView });
  role: 'caller' | 'callee' | null = null;
  media: CallMedia | null = null;
  private channel: CallChannel | null = null;
  private attempt = 0;
  private timers: ReturnType<typeof setTimeout>[] = [];
  /** This app among the person's devices, so that only the one that answers takes the call. */
  readonly device = crypto.randomUUID().slice(0, 8);
  /** Caller: the invite, repeated until someone answers. */
  ring: CallerRing | null = null;
  /** Caller: the same for their closed apps, which a push wakes (ADR 0181). */
  notices: CallNotices | null = null;
  /** Caller: the device that answered ('' for an app that doesn't say). */
  answeredBy: string | null = null;
  /** Caller: the offer, in case the answering device asks again. */
  offer: Record<string, unknown> | null = null;
  /** Callee: the caller's offer is here. */
  answering = false;
  /** What keeps looking for a way for the sound (ADR 0200). */
  path = new CallPath(this);
  private declined: string[] = [];
  /** Calls that ended here, so a repeated invite still on its way doesn't ring again. */
  private finished: string[] = [];

  hasFinished(callId: string): boolean {
    return this.finished.includes(callId);
  }

  /** Declined here: the caller may not have heard it yet. */
  hasDeclined(callId: string): boolean {
    return this.declined.includes(callId);
  }

  patch(next: Partial<CallView>): void {
    this.view = { ...this.view, ...next };
  }

  /** The screen for a new call (ringing, or calling someone). */
  open(phase: CallPhase, callId: string, conversationId: string, peerName: string): void {
    this.view = { ...idleView, phase, callId, conversationId, peerName };
  }

  clearTimers(): void {
    for (const timer of this.timers) clearTimeout(timer);
    this.timers = [];
    this.ring?.stop();
  }

  /** Run `then` after `ms`, unless this call has ended by then. */
  private after(ms: number, then: () => void): void {
    const { callId } = this.view;
    this.timers.push(setTimeout(() => void (this.view.callId === callId && then()), ms));
  }

  /** Forget the call: its sound, its timers and what each side kept for it. */
  private drop(): void {
    this.attempt += 1;
    this.clearTimers();
    this.media?.stop();
    this.media = null;
    this.path.stop();
    this.path = new CallPath(this);
    this.role = null;
    this.ring = null;
    this.notices = null;
    this.answeredBy = null;
    this.offer = null;
    this.answering = false;
  }

  /** web's `logFinishedCall`: one line per call in the chat. A call that connected is
   * reported by both phones (the first report shows); one that didn't, by the caller. */
  private logLine(phase: CallPhase): void {
    const { callId, conversationId, connectedAt } = this.view;
    if (!callId || !conversationId) return;
    let outcome: CallLine['outcome'] | null = null;
    if (connectedAt) outcome = 'completed';
    else if (this.role === 'caller') outcome = phase === 'declined' ? 'declined' : 'missed';
    if (!outcome) return;
    const seconds = connectedAt ? (Date.now() - connectedAt) / 1000 : 0;
    void logChatCall(conversationId, callId, outcome, seconds).catch(() => {
      /* The other phone may still log it. */
    });
  }

  reset(phase: CallPhase = 'idle', notice: string | null = null, logLine = true): void {
    if (logLine && isLive(this.view.phase)) this.logLine(phase);
    if (this.view.callId) this.finished = [...this.finished.slice(-19), this.view.callId];
    // Nobody took it: their phones stop ringing, with a missed call unless they said no.
    if (this.answeredBy === null) {
      if (phase === 'declined') this.notices?.over();
      else this.notices?.missed();
    }
    this.drop();
    const lastDurationMs = this.view.connectedAt ? Date.now() - this.view.connectedAt : null;
    this.view = { ...idleView, phase, peerName: this.view.peerName, notice, lastDurationMs };
  }

  send(type: CallEnvelope['type'], payload?: Record<string, unknown> | null): void {
    const { callId, conversationId } = this.view;
    if (!this.channel || !callId || !conversationId) return;
    this.channel.send({ callId, conversationId, type, payload: payload ?? {} });
  }

  /** Answer an envelope that isn't for the current call (web's auto-reject while busy). */
  reply(to: CallEnvelope, type: CallEnvelope['type']): void {
    const { callId, conversationId } = to;
    this.channel?.send({ callId, conversationId, type, payload: { device: this.device } });
  }

  async ensureMedia(): Promise<CallMedia> {
    if (this.media) return this.media;
    const next = createCallMedia(
      configuredIceServers(),
      (candidate) => this.send('ice', { candidate }),
      // Signalling got through but no audio route did (owner, 2026-11-23: "calls connecting
      // but not actually allowing talking"): say so instead of a silent timer.
      (state) => {
        if (state === 'ok') this.path.found();
        if (this.view.phase !== 'active') return;
        this.patch({
          notice: state === 'failed' ? t("No audio: your networks can't reach each other") : null,
        });
        if (state === 'failed') this.path.failed();
      },
    );
    this.media = next;
    await next.startLocalAudio();
    return next;
  }

  connect(): void {
    if (this.channel) return;
    this.channel = openCallChannel((envelope) => handleEnvelope(this, envelope));
    // The phone was woken for a call before it could say so.
    if (this.view.phase === 'ringing') this.send('ringing');
  }

  disconnect(): void {
    // One device leaving while it rings doesn't end the call for the others, nor for its own page
    // after a reload.
    const { phase, connecting } = this.view;
    if (isLive(phase) && (phase !== 'ringing' || connecting))
      this.send('hangup', { device: this.device });
    this.drop();
    this.channel?.close();
    this.channel = null;
    this.view = { ...idleView };
  }

  async placeDirectCall(
    conversationId: string,
    peerName: string,
    peer: string | null = null,
  ): Promise<void> {
    if (peer) rememberPeer(conversationId, peer);
    this.connect();
    if (isLive(this.view.phase)) return;
    if (!(await micReady())) return;
    const callId = crypto.randomUUID();
    const attempt = this.attempt;
    this.role = 'caller';
    this.open('calling', callId, conversationId, peerName);
    try {
      await this.ensureMedia();
    } catch {
      // Nothing rang, so this isn't a missed call; leave no call line in the chat.
      this.reset('ended', t('Microphone unavailable. Allow microphone access to call.'), false);
      return;
    }
    if (attempt !== this.attempt) return;
    this.notices = ringClosedApps(conversationId, callId);
    this.ring = new CallerRing({
      invite: () => this.send('invite', {}),
      canWake: this.notices.canWake,
      giveUp: (why) => {
        this.send('hangup', { device: this.device });
        if (why === 'unavailable') this.reset('unavailable');
        else this.reset('ended', t('No answer'));
      },
    });
  }

  /** Someone is calling: their invite arrived, or this phone was woken for it (ADR 0181). False
   * if this device can't ring for it: the call is over, or another one is on. */
  incoming(callId: string, conversationId: string, name: string): boolean {
    if (this.hasFinished(callId)) return false;
    if (this.view.callId === callId) return true;
    if (isLive(this.view.phase)) return false;
    this.clearTimers();
    this.role = 'callee';
    this.open('ringing', callId, conversationId, name);
    this.send('ringing');
    this.after(RING_MAX_MS, () => {
      if (this.view.phase === 'ringing' && !this.view.connecting) this.reset('ended');
    });
    return true;
  }

  async acceptCall(): Promise<void> {
    const { phase, callId, connecting } = this.view;
    if (phase !== 'ringing' || this.role !== 'callee' || connecting) return;
    this.clearTimers();
    this.patch({ connecting: true });
    try {
      await this.ensureMedia();
    } catch {
      if (this.view.callId !== callId) return;
      this.send('reject', { device: this.device });
      this.reset('ended', t('Microphone unavailable'));
      return;
    }
    if (this.view.callId !== callId) return;
    // Said again until the caller's offer arrives: an app opened by the call may not be in touch
    // with them yet, or not even connected.
    const say = (): void => {
      if (!this.answering) this.send('accept', { device: this.device });
    };
    say();
    this.timers.push(setInterval(say, INVITE_REPEAT_MS));
    this.connectSoon();
  }

  /** Between Accept and sound: give up if the other side never comes. */
  connectSoon(): void {
    this.after(CONNECT_MS, () => {
      if (this.view.phase === 'active') return;
      this.send('hangup', { device: this.device });
      this.reset('ended');
    });
  }

  declineCall(): void {
    const { phase, callId } = this.view;
    if (phase !== 'ringing' || !callId) return;
    this.declined = [...this.declined.slice(-19), callId];
    this.send('reject', { device: this.device });
    this.reset('idle');
  }

  hangUpCall(): void {
    if (!isLive(this.view.phase)) return;
    const wasActive = this.view.phase === 'active';
    this.send('hangup', { device: this.device });
    this.reset(wasActive ? 'ended' : 'idle');
  }

  toggleMute(): void {
    if (!this.media || (this.view.phase !== 'active' && this.view.phase !== 'calling')) return;
    const muted = !this.view.muted;
    this.media.setMuted(muted);
    this.patch({ muted });
  }

  async toggleSpeaker(): Promise<void> {
    if (!this.media || (this.view.phase !== 'active' && this.view.phase !== 'calling')) return;
    const next = !this.view.speaker;
    if (await this.media.setSpeaker(next)) this.patch({ speaker: next });
  }

  dismiss(): void {
    if (this.view.phase !== 'idle' && !isLive(this.view.phase)) this.view = { ...idleView };
  }
}

/** The page's one call session; the call screen drives it, Messages starts calls with it. */
export const calls = new CallSession();
