import type { VoteChoice } from './governance.ts';

/** How long a vote waits for Undo before it is sent for good (ADR 0190). */
export const UNDO_MS = 5_000;

/** One vote, with everything it needs captured when the button was tapped. */
export interface HeldVote {
  project: string;
  proposal: string;
  choice: VoteChoice;
  /** Writes that must be in first (a plan's ratings). */
  ready?: () => Promise<unknown>;
  /** The vote arrived: the page reads itself again. */
  after?: () => Promise<unknown>;
}

export interface FailedVote {
  vote: HeldVote;
  why: string;
}

export interface HoldView {
  /** The vote that can still be undone. */
  waiting: HeldVote | null;
  failed: FailedVote[];
  /** What you answered by proposal: waiting, on its way, or not read back by a page yet. */
  answers: Record<string, VoteChoice>;
}

export interface HoldDeps {
  send: (vote: HeldVote) => Promise<void>;
  /** Runs `then` after `ms`; the answer cancels it. */
  later: (ms: number, then: () => void) => () => void;
  show: (view: HoldView) => void;
  /** Remembers the vote on the device, so closing the app can't lose it. */
  keep: (vote: HeldVote, going: boolean) => void;
  forget: (vote: HeldVote) => void;
  explain: (error: unknown) => string;
}

/**
 * Votes wait here for five seconds, so a wrong tap can be undone (ADR 0190), a changed one too
 * (ADR 0191). One waits at a time: a vote on something else sends the first; the other answer to the
 * same question takes its place. They go out one after another, in the order cast.
 */
export class VoteHold {
  #deps: HoldDeps;
  #waiting: HeldVote | null = null;
  /** What Undo goes back to: an earlier answer to the same question still on its way. */
  #before: VoteChoice | undefined;
  #cancel: () => void = () => undefined;
  #failed: FailedVote[] = [];
  #answers: Record<string, VoteChoice> = {};
  #line: Promise<void> = Promise.resolve();
  #misses = 0;

  constructor(deps: HoldDeps) {
    this.#deps = deps;
  }

  /** Hold a vote; the same answer again is ignored (a double tap). */
  hold(vote: HeldVote): void {
    if (this.#answers[vote.proposal] === vote.choice) return;
    if (this.#waiting?.proposal === vote.proposal) {
      this.#cancel();
    } else {
      void this.flush();
      this.#before = this.#answers[vote.proposal];
    }
    this.#failed = this.#failed.filter((f) => f.vote.proposal !== vote.proposal);
    this.#answers = { ...this.#answers, [vote.proposal]: vote.choice };
    this.#waiting = vote;
    this.#deps.keep(vote, false);
    this.#cancel = this.#deps.later(UNDO_MS, () => void this.flush());
    this.#show();
  }

  undo(): void {
    const vote = this.#waiting;
    if (!vote) return;
    this.#cancel();
    this.#waiting = null;
    if (this.#before) this.#answers = { ...this.#answers, [vote.proposal]: this.#before };
    else this.#unanswer(vote);
    this.#deps.forget(vote);
    this.#show();
  }

  /** Send what waits now. Answers once nothing is on its way: false if a vote just failed. */
  async flush(): Promise<boolean> {
    const misses = this.#misses;
    const vote = this.#waiting;
    if (vote) {
      this.#cancel();
      this.#waiting = null;
      this.#go(vote);
    }
    await this.#line;
    return this.#misses === misses;
  }

  retry(proposal: string): void {
    const again = this.#failed.find((f) => f.vote.proposal === proposal);
    if (!again) return;
    this.resend(again.vote);
  }

  /** Give up on a vote that didn't go through. */
  dismiss(proposal: string): void {
    const gone = this.#failed.find((f) => f.vote.proposal === proposal);
    if (!gone) return;
    this.#failed = this.#failed.filter((f) => f !== gone);
    this.#deps.forget(gone.vote);
    this.#show();
  }

  /** Send a vote that failed, or one the app was closed on. */
  resend(vote: HeldVote): void {
    if (vote.proposal in this.#answers) return;
    this.#answers = { ...this.#answers, [vote.proposal]: vote.choice };
    this.#go(vote);
  }

  #go(vote: HeldVote): void {
    this.#failed = this.#failed.filter((f) => f.vote.proposal !== vote.proposal);
    this.#deps.keep(vote, true);
    this.#line = this.#line.then(() => this.#deliver(vote));
    this.#show();
  }

  async #deliver(vote: HeldVote): Promise<void> {
    try {
      await vote.ready?.();
      await this.#deps.send(vote);
    } catch (e) {
      this.#misses += 1;
      this.#settled(vote);
      this.#failed = [...this.#failed, { vote, why: this.#deps.explain(e) }];
      this.#show();
      return;
    }
    if (!this.#changing(vote)) this.#deps.forget(vote);
    // Once the page has read itself again it shows the vote, and one from another device later. A
    // page that can't is not a vote that failed: the answer stays.
    void vote
      .after?.()
      .then(() => {
        this.#settled(vote);
        this.#show();
      })
      .catch(() => undefined);
  }

  /** Whether the other answer to the same question waits now. */
  #changing(vote: HeldVote): boolean {
    return this.#waiting?.proposal === vote.proposal;
  }

  /** `vote` is no longer on its way: only a newer answer to the same question stays. */
  #settled(vote: HeldVote): void {
    if (this.#changing(vote)) this.#before = undefined;
    else if (this.#answers[vote.proposal] === vote.choice) this.#unanswer(vote);
  }

  #unanswer(vote: HeldVote): void {
    this.#answers = Object.fromEntries(
      Object.entries(this.#answers).filter(([proposal]) => proposal !== vote.proposal),
    );
  }

  #show(): void {
    this.#deps.show({ waiting: this.#waiting, failed: this.#failed, answers: this.#answers });
  }
}
