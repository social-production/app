import type { Board, BoardMember } from '#lib/domain/board.ts';
import type { Person } from '#lib/domain/people.ts';
import { getBoard, voteOnBoard, volunteerForBoard } from '#lib/services/board.ts';
import type { BoardAct, Takedown } from '#lib/domain/takedowns.ts';
import { explain } from '#lib/services/errors.ts';
import { getPerson, myAgent } from '#lib/services/people.ts';
import { boardActivity, voteToPutBack } from '#lib/services/takedowns.ts';
import { requireViewer } from '#lib/stores/authNotice.svelte.ts';

/** The Platform channel's moderator board (ADR 0095, web's PlatformBoardPanel data). */
export class BoardState {
  board = $state<Board | null>(null);
  people = $state<Record<string, Person>>({});
  /** The viewer's key, so their row comes first and has no vote buttons. */
  me = $state('');
  /** web's `canVolunteer`: anyone not found to be a bot (ADR 0118). */
  canVolunteer = $state(false);
  error = $state<string>();
  /** What moderators did (ADR 0184), read when the Activity tab opens. */
  acts = $state<BoardAct[] | null>(null);
  actsError = $state<string>();

  async load(): Promise<void> {
    this.error = undefined;
    try {
      const board = await getBoard();
      const agents = [...board.moderators, ...board.candidates].map((m) => m.agent);
      const me = await myAgent().catch(() => '');
      this.me = me;
      const missing = [...agents, me].filter(
        (a, i, all) => a && all.indexOf(a) === i && !this.people[a],
      );
      const found = await Promise.all(missing.map(getPerson));
      this.people = { ...this.people, ...Object.fromEntries(found.map((p) => [p.agent, p])) };
      this.canVolunteer = !!me && !!this.people[me] && this.people[me].standing.level !== 'Paused';
      this.board = board;
    } catch (e) {
      this.error = explain(e);
    }
  }

  loadActs = async (): Promise<void> => {
    this.actsError = undefined;
    try {
      const acts = await boardActivity();
      // Former moderators too: their names come with what they did.
      const by = acts.map((a) => (a.type === 'merged' ? a.by : a.takedown.by));
      const missing = by.filter((a, i) => by.indexOf(a) === i && !this.people[a]);
      const found = await Promise.all(missing.map(getPerson));
      this.people = { ...this.people, ...Object.fromEntries(found.map((p) => [p.agent, p])) };
      this.acts = acts;
    } catch (e) {
      this.actsError = explain(e);
    }
  };

  putBack = async (takedown: Takedown, yes: boolean): Promise<void> => {
    try {
      await voteToPutBack(takedown.id, yes);
    } catch (e) {
      throw new Error(explain(e), { cause: e });
    }
    await this.loadActs();
  };

  volunteer = async (on: boolean): Promise<void> => {
    if (!requireViewer('Sign in to volunteer as a moderator.')) return;
    try {
      await volunteerForBoard(on);
    } catch (e) {
      throw new Error(explain(e), { cause: e });
    }
    await this.load();
  };

  vote = async (member: BoardMember, vote: 1 | -1 | 0): Promise<void> => {
    if (!requireViewer('Sign in to vote on moderators.')) return;
    try {
      await voteOnBoard(member.agent, vote);
    } catch (e) {
      throw new Error(explain(e), { cause: e });
    }
    await this.load();
  };
}
