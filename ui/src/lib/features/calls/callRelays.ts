import {
  callRelay,
  memberRelays,
  relayAnswers,
  relayServer,
  type MemberRelay,
} from '#lib/services/callRelay.ts';

import type { CallSession } from './callSession.svelte.ts';

/** Members' relays tried for one new way: a few may be switched off, but a call can't wait long. */
const MOST_TRIED = 3;
/** How long after asking the first offer or answer waits for the seed's pass; then the call starts directly. */
const FIRST_MS = 1_000;
/** An agent's key as text is 53 characters. */
const KEY_MAX = 64;

const shuffled = <T>(list: T[]): T[] =>
  list
    .map((one) => ({ one, at: Math.random() }))
    .sort((a, b) => a.at - b.at)
    .map(({ one }) => one);

/**
 * Who passes this call's sound on when the two can't reach each other: the seed first (ADR 0201), and
 * a member's computer when the seed doesn't answer or its way brings no sound (ADR 0209). Both phones
 * must use the same one. For the seed they need no words; a member's relay is picked by the caller,
 * who names it in the offer, and the other phone looks it up by itself.
 *
 * The seed's is there from the first moment when both are fine with relays (owner, 1 Jan 2027): the call
 * starts there and the browser moves it to a direct way when there is one. A member's relay hears
 * nothing before that has failed.
 */
export class CallRelays {
  /** There is somebody to pass the sound on. */
  private ready = false;
  private seed: Promise<RTCIceServer | null> | null = null;
  private seedUsed = false;
  private askedAt = 0;
  private members: Promise<MemberRelay[]> | null = null;
  /** The member's relay this call uses now. */
  private named: string | null = null;
  /** The one the caller names in its newest offer. */
  private told: string | null = null;
  private readonly tried = new Set<string>();
  /** There was sound with the present way, so the next try keeps it. */
  private good = false;

  /** The other person's device calls only directly. A relay used on this side alone would still be
   * told their address, so neither side uses one. */
  private theyDirect = false;
  /** Their app knows members' relays; one from before asks only the seed. */
  private theyKnow = false;
  /** Their app uses the seed's from the first moment; one from before this waits for a second try. */
  private theySoon = false;

  constructor(private readonly session: CallSession) {}

  /** One of the two calls only directly. */
  get none(): boolean {
    return this.theyDirect || this.session.onlyDirect;
  }

  /** For the accept and for each offer, which come before either side asks for a relay. */
  says(): { direct?: true; relays?: true; soon?: true; relay?: string } {
    if (this.session.onlyDirect) return { direct: true };
    const relay = this.session.role === 'caller' ? this.named : null;
    return { relays: true, soon: true, ...(relay ? { relay } : {}) };
  }

  /** What the other side's accept or offer says about that. */
  hears(payload: Record<string, unknown> | null | undefined): void {
    if (payload?.['direct'] === true) this.theyDirect = true;
    if (payload?.['relays'] === true) this.theyKnow = true;
    if (payload?.['soon'] === true) this.theySoon = true;
    const relay = payload?.['relay'];
    this.told = typeof relay === 'string' && relay.length <= KEY_MAX ? relay : null;
  }

  /** There is a way for the sound. */
  works(): void {
    this.good = true;
  }

  /** There is a relay that this call hasn't tried yet, so the direct way gets less time. */
  get inReserve(): boolean {
    return this.ready && !this.seedUsed;
  }

  /** Callee, on Accept: the seed's pass is here by the time of the offer. */
  early(): void {
    if (this.theySoon) this.ask();
  }

  /** Before the first offer or answer: the seed's relay with it, when both are fine with that. */
  async first(): Promise<void> {
    if (this.none || !this.theySoon) return;
    this.ask();
    const left = Math.max(0, this.askedAt + FIRST_MS - Date.now());
    const late = new Promise<null>((done) => setTimeout(() => done(null), left));
    const seed = await Promise.race([this.seed, late]);
    if (!seed || this.seedUsed || this.over()) return;
    this.seedUsed = true;
    this.session.media?.useRelay(seed);
  }

  /** The call is being set up: have the seed's pass at hand, or know who else there is. */
  ask(): void {
    const { callId } = this.session.view;
    if (this.seed || !callId || this.none) return;
    this.askedAt = Date.now();
    this.seed = callRelay(callId);
    void this.seed.then(async (seed) => {
      if (!seed && (this.none || !this.theyKnow)) return;
      if (seed || (await this.list()).length) this.ready = true;
    });
  }

  /** Members' relays, read once; again if there were none. */
  private async list(): Promise<MemberRelay[]> {
    this.members ??= memberRelays();
    const list = await this.members;
    if (!list.length) this.members = null;
    return list;
  }

  /** Before a new try, on both sides. */
  async use(): Promise<void> {
    if (this.none) return;
    if (this.session.role === 'callee' && this.told) return this.useTold(this.told);
    const keep = this.good && (this.seedUsed || !!this.named);
    this.good = false;
    if (keep) return;
    const seed = await this.seed;
    if (this.over()) return;
    if (seed && !this.seedUsed) {
      this.seedUsed = true;
      this.session.media?.useRelay(seed);
    } else if (this.session.role === 'caller' && this.theyKnow) await this.pick();
  }

  /** The call ended meanwhile, or somebody wants no relay. */
  private over(): boolean {
    return this.none || this.session.path.relays !== this;
  }

  /** Caller: one that this call hasn't tried and that answers. One after the other, so that nobody but
   * who passes the call on learns this phone's internet address. */
  private async pick(): Promise<void> {
    const untried = (await this.list()).filter((r) => !this.tried.has(r.agent));
    if (this.over()) return;
    const some = shuffled(untried).slice(0, MOST_TRIED);
    for (const relay of some) {
      this.tried.add(relay.agent);
      const works = await relayAnswers(relay);
      if (this.over()) return;
      if (works) return this.through(relay);
    }
  }

  /** Callee: the relay the caller named, if members approved it as far as this phone's own node can
   * see. Its address and key come from there too, never from the offer. */
  private async useTold(agent: string): Promise<void> {
    if (agent === this.named) return;
    const known = async () => (await this.list()).find((r) => r.agent === agent);
    let relay = await known();
    if (!relay) {
      this.members = null; // It may be newer than the list, read when the call began.
      relay = await known();
    }
    if (relay && !this.over()) await this.through(relay);
  }

  private async through(relay: MemberRelay): Promise<void> {
    const { callId } = this.session.view;
    if (!callId) return;
    const server = await relayServer(relay, callId);
    if (this.over()) return;
    this.named = relay.agent;
    this.session.media?.useRelay(server);
  }
}
