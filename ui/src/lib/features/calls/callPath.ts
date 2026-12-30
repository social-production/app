import { INVITE_REPEAT_MS } from '#lib/domain/callTiming.ts';
import { t } from '#lib/i18n/index.ts';
import { callRelay } from '#lib/services/callRelay.ts';

import type { CallSession } from './callSession.svelte.ts';

/**
 * Finding a way for the sound (ADR 0200). Signals are best effort, so what the other side needs is
 * said again until there is a path: the caller repeats its offer until the answer is here, and
 * both repeat their candidates. A path that fails is tried again from the start, by the caller.
 */

/** Twelve repeats outlast a try: ICE gives up after about 15 s. */
const REPEATS = 12;
/** New tries after a path has failed; a path that works sets this back. */
const TRIES = 5;
/** Networks that can meet do so within seconds. The browser takes 15 to give up, and what helps
 * then is another try, so the caller starts it sooner. */
const TRY_MS = 6_000;
/** With a relay ready, the first try gets only this long: a direct way is found by then, or rarely. */
const DIRECT_MS = 2_000;

export class CallPath {
  /** Which try this is; an app from before this never says, which is the first. */
  round = 0;
  /** Caller: the offer is out and not yet answered. */
  waiting = false;
  /** Callee: the answer to this round's offer, in case it is asked for again. */
  answer: Record<string, unknown> | null = null;
  private triesLeft = TRIES;
  private said = 0;
  private answeredAt = 0;
  /** This try has failed; browsers say so more than once. */
  private over = false;
  private timer: ReturnType<typeof setInterval> | null = null;

  /** Somebody who passes the sound on when the two can't reach each other (ADR 0201). Asked for at
   * the start, used from the second try on, so a call that can go direct never touches it. */
  private relay: Promise<RTCIceServer | null> | null = null;
  private relayReady = false;

  /** The other person's device calls only directly. A relay used on this side alone would still be
   * told their address, so neither side uses one. */
  private theyDirect = false;

  constructor(private readonly session: CallSession) {}

  private get noRelay(): boolean {
    return this.theyDirect || this.session.onlyDirect;
  }

  /** For the accept and for each offer, which come before either side asks for a relay. */
  says(): { direct?: true } {
    return this.session.onlyDirect ? { direct: true } : {};
  }

  /** What the other side's accept or offer says about that. */
  hears(payload: Record<string, unknown> | null | undefined): void {
    if (payload?.['direct'] === true) this.theyDirect = true;
  }

  /** The call is being set up: have a relay's pass at hand. */
  private askRelay(): void {
    const { callId } = this.session.view;
    if (this.relay || !callId || this.noRelay) return;
    this.relay = callRelay(callId);
    void this.relay.then((relay) => (this.relayReady = relay !== null));
  }

  /** Before a new try, on both sides. */
  async withRelay(): Promise<void> {
    const relay = await this.relay;
    if (!relay || this.noRelay || this.session.path !== this) return;
    this.relay = Promise.resolve(null); // Once is enough.
    this.session.media?.addRelay(relay);
  }

  /** The offer or the answer of this round has just gone out. */
  begin(): void {
    this.stop();
    this.askRelay();
    this.over = false;
    this.said = 0;
    this.timer = setInterval(() => this.again(), INVITE_REPEAT_MS);
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  /** Caller: the answer to this round is here. */
  answered(): void {
    this.waiting = false;
    this.answeredAt = Date.now();
  }

  /** What the browser says about the path. */
  heard(state: 'ok' | 'failed'): void {
    if (state === 'failed') {
      if (this.session.view.phase === 'active') this.failed();
      return;
    }
    this.stop();
    this.over = false;
    this.triesLeft = TRIES;
    if (this.session.view.phase === 'active')
      this.session.patch({ notice: null, hint: null, detail: null });
  }

  /** Signalling got through but no audio route did (owner, 2026-11-23: "calls connecting but not
   * actually allowing talking"): say so instead of a silent timer. */
  tell(): void {
    this.session.patch({
      notice: t("No audio: your networks can't reach each other"),
      hint: this.session.onlyDirect ? t('“Only call directly” is on in Settings.') : null,
    });
  }

  /** No way through: the caller starts the next round. A failure while that is under way is old. */
  private failed(quietly = false): void {
    if (this.over || this.waiting) return;
    this.over = true;
    this.stop();
    // For the owner to photograph: what each phone saw of a call without sound.
    void this.session.media?.keep().then(
      (detail) => this.session.view.phase === 'active' && this.session.patch({ detail }),
      () => undefined,
    );
    if (!quietly) this.tell();
    if (this.session.role !== 'caller' || this.triesLeft === 0) return;
    this.triesLeft -= 1;
    this.round += 1;
    this.waiting = true;
    void this.offerAgain().catch(() => this.stop());
  }

  private async offerAgain(): Promise<void> {
    const { session, round } = this;
    await this.withRelay();
    const offer = await session.media?.createOffer(round);
    if (!offer || session.path !== this) return;
    session.offer = { ...session.offer, type: offer.type, sdp: offer.sdp, round, ...this.says() };
    session.send('offer', session.offer);
    this.begin();
  }

  private again(): void {
    const enough = this.relayReady && this.round === 0 ? DIRECT_MS : TRY_MS;
    const slow = !this.waiting && Date.now() - this.answeredAt > enough;
    // The first time it is only slow; the second is worth telling.
    if (slow && this.session.role === 'caller' && this.triesLeft > 0)
      return this.failed(this.round === 0);
    if (++this.said > REPEATS) return this.stop();
    const { session } = this;
    session.media?.look();
    if (this.waiting && session.offer) session.send('offer', session.offer);
    // All in one signal; an app from before this reads only `candidate`, so that one takes turns.
    const candidates = session.media?.localCandidates() ?? [];
    const candidate = candidates[(this.said - 1) % candidates.length];
    if (candidate) session.send('ice', { candidate, candidates });
  }
}

/** Which try a signal belongs to. */
export function roundIn(payload: Record<string, unknown> | null | undefined): number {
  const round = payload?.['round'];
  return typeof round === 'number' && Number.isInteger(round) && round > 0 ? round : 0;
}

/** Every candidate in an `ice` signal: one, or all of the other side's again. */
export function candidatesIn(
  payload: Record<string, unknown> | null | undefined,
): RTCIceCandidateInit[] {
  const all = payload?.['candidates'];
  const list: unknown[] = Array.isArray(all) ? all.slice(0, 128) : [payload?.['candidate']];
  return list.filter((c): c is RTCIceCandidateInit => !!c && typeof c === 'object');
}
