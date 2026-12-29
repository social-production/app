import { rememberedAccount } from '#lib/holo/index.ts';
import { t } from '#lib/i18n/index.ts';
import { UNDO_MS, VoteHold, type HeldVote, type HoldView } from '#lib/domain/voteHold.ts';

import { requireViewer } from './authNotice.svelte.ts';
import { connection } from './connection.svelte.ts';

/** A vote that never got an answer is a vote that failed. */
const TOO_LONG_MS = 45_000;
/** Older than this and still waiting: the app was closed on it (another tab's would be gone). */
const LEFT_BEHIND_MS = 3 * UNDO_MS;
const PREFIX = 'held-vote:';

type Kept = Pick<HeldVote, 'project' | 'proposal' | 'choice'> & { at: number; going: boolean };

interface Way {
  send: (vote: HeldVote) => Promise<void>;
  explain: (error: unknown) => string;
}

const unreachable = () => new Error(t('Check your connection, then reload the page.'));

function readKept(key: string): Kept | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as Kept | null;
  } catch {
    return null;
  }
}

const later = (ms: number, then: () => void): (() => void) => {
  const timer = setTimeout(then, ms);
  return () => clearTimeout(timer);
};

/**
 * Votes that can still be undone (ADR 0190), shared by every page and sheet. HeldVoteHost
 * connects it to the network, shows its bar and sends what waits when the page is left.
 */
class HeldVotes {
  #view = $state.raw<HoldView>({ waiting: null, failed: [], answers: {} });
  #way: Way | null = null;
  readonly #hold = new VoteHold({
    send: (vote) => this.#send(vote),
    later,
    show: (view) => (this.#view = view),
    keep: (vote, going) => this.#keep(vote, going),
    forget: (vote) => this.#forget(vote),
    explain: (e) => this.#way?.explain(e) ?? String(e),
  });

  get waiting() {
    return this.#view.waiting;
  }
  get failed() {
    return this.#view.failed;
  }
  /** Your answers by proposal, for `domain/heldAnswers.ts`. */
  get answers() {
    return this.#view.answers;
  }

  connect(way: Way): void {
    this.#way = way;
  }

  /** Someone signed out is asked to sign in, and nothing says they voted (ADR 0204). */
  hold = (vote: HeldVote): void => {
    if (requireViewer()) this.#hold.hold(vote);
  };
  undo = (): void => this.#hold.undo();
  flush = (): Promise<boolean> => this.#hold.flush();
  retry = (proposal: string): void => this.#hold.retry(proposal);
  dismiss = (proposal: string): void => this.#hold.dismiss(proposal);

  /** Votes this person cast here just before the app was closed go out now. */
  resume(): () => void {
    const mine = this.#key('');
    let again: (() => void) | undefined;
    if (!mine) return () => undefined;
    let wait = 0;
    for (const key of Object.keys(localStorage).filter((k) => k.startsWith(mine))) {
      const kept = readKept(key);
      if (!kept) continue;
      const left = kept.going ? 0 : kept.at + LEFT_BEHIND_MS - Date.now();
      if (left <= 0) this.#hold.resend(kept);
      else wait = Math.max(wait, left);
    }
    if (wait > 0) again = later(wait, () => void (again = this.resume()));
    return () => again?.();
  }

  async #send(vote: HeldVote): Promise<void> {
    const way = this.#way;
    if (!way) throw unreachable();
    let stop: () => void = () => undefined;
    const slow = new Promise<never>((_, reject) => {
      stop = later(TOO_LONG_MS, () => reject(unreachable()));
    });
    await Promise.race([way.send(vote), slow]).finally(() => stop());
  }

  /** Whose votes these are. A page shows its last copy before the connection is made, so then it
   * is whoever was signed in here. */
  get agent(): string | null {
    const now = connection.current;
    if (now.status === 'connected') return now.agent;
    return now.status === 'signed-out' ? null : rememberedAccount();
  }

  #key(proposal: string): string | null {
    return this.agent && `${PREFIX}${this.agent}:${proposal}`;
  }

  #keep({ project, proposal, choice }: HeldVote, going: boolean): void {
    const key = this.#key(proposal);
    const kept: Kept = { project, proposal, choice, going, at: Date.now() };
    try {
      if (key) localStorage.setItem(key, JSON.stringify(kept));
    } catch {
      // No room or no storage: the vote still goes out from here.
    }
  }

  #forget({ proposal }: HeldVote): void {
    const key = this.#key(proposal);
    if (key) localStorage.removeItem(key);
  }
}

export const heldVotes = new HeldVotes();
