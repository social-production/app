import { t } from '#lib/i18n/index.ts';
import type { Proposal, VoteChoice } from '#lib/domain/governance.ts';
import { proposalsAnswered } from '#lib/domain/heldAnswers.ts';
import { NAME_COMING } from '#lib/domain/people.ts';
import { explain } from '#lib/services/errors.ts';
import { addCommunityOrganizer } from '#lib/services/closedCommunities.ts';
import { closeProposal, listProposals, propose } from '#lib/services/governance.ts';
import { namesAsTheyCome } from '#lib/services/names.ts';
import { heldVotes } from '#lib/stores/heldVotes.svelte.ts';

/** A scope decision with its proposer's name (web's ScopeProposal). */
export interface ScopeDecision extends Proposal {
  proposer: string;
}

/** web's ScopeSettings for one channel or community: its open and past decisions (ADR 0068). */
export class ScopeGovernance {
  #read = $state.raw<Proposal[]>([]);
  /** Proposers' names as they come: the decisions don't wait for them. */
  private names = $state<Record<string, string>>({});
  readonly #named = $derived(
    this.#read.map((p) => ({ ...p, proposer: this.names[p.author] ?? NAME_COMING })),
  );
  readonly #open = $derived(this.#named.filter((p) => p.status === 'Open'));
  /** With your own votes, also those still waiting for Undo (ADR 0190). */
  readonly open = $derived(proposalsAnswered(this.#open, heldVotes.answers));
  readonly past = $derived(this.#named.filter((p) => p.status !== 'Open'));
  loaded = $state(false);
  busy = $state(false);
  message = $state<string>();

  constructor(
    private readonly id: string,
    private readonly isMember: () => boolean,
  ) {}

  /** Open decisions the viewer can still vote on (web's viewerCanVote). */
  get votable(): ScopeDecision[] {
    return this.isMember() ? this.open.filter((p) => p.myVote === null) : [];
  }

  async load(): Promise<void> {
    try {
      let proposals = await listProposals(this.id);
      // Whoever loads next writes the Outcome of a decided vote (ADR 0033), as on projects.
      const settled = this.isMember() ? proposals.filter((p) => p.settled) : [];
      if (settled.length > 0) {
        await Promise.all(settled.map((p) => closeProposal(this.id, p.id)));
        proposals = await listProposals(this.id);
      }
      this.#read = proposals;
      void namesAsTheyCome(
        proposals.map((p) => p.author),
        (agent, name) => (this.names[agent] = name),
      );
    } catch (e) {
      this.message = explain(e);
    } finally {
      this.loaded = true;
    }
  }

  /** web's "Propose change": a new description, picture or cover (the name is the handle and
   * stays; ADR 0109). `null` leaves a field as it is. */
  proposeEdit(change: {
    description: string | null;
    picture: string | null;
    cover: string | null;
  }): Promise<boolean> {
    const set = (hash: string | null) => (hash ? { Set: hash } : null);
    const edit = {
      title: null,
      description: change.description,
      location: null,
      picture: set(change.picture),
      cover: set(change.cover),
    };
    return this.run(() => propose(this.id, { Edit: edit }));
  }

  /** web's "Username to remove": a member vote, or at once in an organizer-run community. */
  removeMember(agent: string): Promise<boolean> {
    return this.run(() => propose(this.id, { RemoveMember: { agent } }));
  }

  /** web's "Username to make organizer" (organizer-run private communities). */
  addOrganizer(agent: string): Promise<boolean> {
    return this.run(() => addCommunityOrganizer(this.id, agent));
  }

  vote(proposal: string, choice: VoteChoice): void {
    heldVotes.hold({ project: this.id, proposal, choice, after: () => this.load() });
  }

  private async run(write: () => Promise<void>): Promise<boolean> {
    if (this.busy) return false;
    this.busy = true;
    this.message = undefined;
    try {
      await write();
      await this.load();
      return true;
    } catch (e) {
      this.message = explain(e);
      return false;
    } finally {
      this.busy = false;
    }
  }
}

/** web's describeScopeProposal: one line saying what a decision would change. */
export function describeDecision(p: Proposal, memberName: (agent: string) => string): string {
  if ('RemoveMember' in p.kind)
    return t('Remove {name}', { name: memberName(p.kind.RemoveMember.agent) });
  if ('Edit' in p.kind) {
    const e = p.kind.Edit;
    if (e.description !== null) return t('New description');
    if (e.cover && !e.picture) return t('New cover');
    if (e.picture && !e.cover) return t('New picture');
    return e.picture ? t('New picture and cover') : t('New settings');
  }
  return t('New settings');
}
