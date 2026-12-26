/**
 * How long a caller keeps trying (ADR 0181). Direct signals are best effort and a closed phone
 * has to be woken, opened and connected first, so the invite repeats until someone answers.
 */

/** A signal sent while the other page reloads is lost: say it again this often. */
export const INVITE_REPEAT_MS = 2_500;

/** Nobody's app answered and no phone or browser can be woken: they can't be reached. */
export const NO_DEVICE_MS = 15_000;

/**
 * Nobody's app answered, but a push is on its way to a closed one. Google delivers it within
 * about 5 s (and drops it after 30), the phone rings for 45 s (`Calls.kt` RING_MS), and an app
 * opened late in that still needs about 5.5 s to start (Galaxy S26) and a few more to be in touch.
 */
export const WAKE_MS = 60_000;

/** An app is ringing: phone apps give a person about this long to pick up (web's NO_ANSWER_MS). */
export const NO_ANSWER_MS = 45_000;

/** An app that only just opened still gets this long to be answered. */
export const LATE_RING_MS = 25_000;

/** Between Accept and sound: after this the call won't come. */
export const CONNECT_MS = 40_000;

/** A ring nobody ends (the caller's phone died) stops by itself, after any caller has given up. */
export const RING_MAX_MS = WAKE_MS + LATE_RING_MS + 5_000;

/** Why the caller gave up: nobody's app answered, or it rang and nobody picked up. */
export type GaveUp = 'unavailable' | 'unanswered';

/** After how long to give up, `ackedAt` being when an app first said it is ringing (or null). */
export function giveUpAfter(canWake: boolean, ackedAt: number | null): number {
  if (ackedAt === null) return canWake ? WAKE_MS : NO_DEVICE_MS;
  // One of their devices may ring at once while another still has to be woken.
  return Math.max(canWake ? WAKE_MS : NO_ANSWER_MS, ackedAt + LATE_RING_MS);
}

interface Hooks {
  invite(): void;
  giveUp(why: GaveUp): void;
  /** Whether a closed app of theirs can be woken; until it is known, assume it can. */
  canWake: Promise<boolean>;
}

/** The caller's side of a ring: repeats the invite, and gives up when nobody answers. */
export class CallerRing {
  private readonly began = Date.now();
  private ackedAt: number | null = null;
  private canWake = true;
  private readonly timer: ReturnType<typeof setInterval>;

  constructor(private readonly hooks: Hooks) {
    void hooks.canWake.then(
      (can) => (this.canWake = can),
      () => (this.canWake = false),
    );
    hooks.invite();
    this.timer = setInterval(() => this.again(), INVITE_REPEAT_MS);
  }

  /** One of their apps says it is ringing. */
  acked(): void {
    this.ackedAt ??= Date.now() - this.began;
  }

  stop(): void {
    clearInterval(this.timer);
  }

  private again(): void {
    if (Date.now() - this.began < giveUpAfter(this.canWake, this.ackedAt)) {
      this.hooks.invite();
      return;
    }
    this.stop();
    this.hooks.giveUp(this.ackedAt === null ? 'unavailable' : 'unanswered');
  }
}
