import {
  votedProposal,
  type SoftwareGovernance,
  type SoftwarePullRequest,
  type SoftwareRequest,
} from '#lib/domain/software.ts';
import { softwareAnswered } from '#lib/domain/heldAnswers.ts';
import { softwareDockVotes, softwareHistory } from '#lib/domain/softwareVotes.ts';
import { explain } from '#lib/services/errors.ts';
import { closeProposal } from '#lib/services/governance.ts';
import { namesOf } from '#lib/services/people.ts';
import { joinProject } from '#lib/services/projects.ts';
import { loadSoftware, proposeSoftware } from '#lib/services/software.ts';
import { heldVotes } from '#lib/stores/heldVotes.svelte.ts';

import { tellApprovals } from '../detail/outcomeNotices.ts';

/** The five things web's SoftwareGovernanceWizard does. */
export type SoftwareMode =
  'create-pr' | 'vote-pr' | 'record-merge' | 'merge-capability' | 'repository-replacement';

/**
 * web's ProjectSoftwareGovernancePanel state (ADR 0086): the governance zome's `software`
 * read, the open wizard and its pull request, and the writes behind it. A pull request's
 * vote is the pull request's own while it is approved, then its recorded merge's.
 */
export class SoftwareState {
  #read = $state.raw<SoftwareGovernance | null>(null);
  /** With your own votes, also those still waiting for Undo (ADR 0190). */
  readonly governance = $derived(softwareAnswered(this.#read, heldVotes.answers));
  names = $state<Record<string, string>>({});
  error = $state('');
  busy = $state(false);
  mode = $state<SoftwareMode | null>(null);
  activeId = $state<string | null>(null);
  /** The pull request a link already opened (`softwareLink.ts`). */
  linked: string | null = null;

  constructor(readonly projectId: string) {}

  readonly active = $derived(
    this.governance?.pullRequests.find((p) => p.id === this.activeId) ?? null,
  );

  /** The History tab's and Past activity's software decisions. */
  readonly history = $derived(softwareHistory(this.governance, this.names));
  /** Take part's merge capability and repository votes. */
  readonly dockVotes = $derived(softwareDockVotes(this.governance, this.names));

  async load(): Promise<void> {
    try {
      let g = await loadSoftware(this.projectId);
      // A vote that decided a request may have been cast before the voter saw every other
      // vote; a member who loads it next writes the Outcome (ADR 0033), as for proposals.
      const settled = g.canPropose ? settledOf(g) : [];
      if (settled.length > 0) {
        await Promise.all(settled.map((id) => closeProposal(this.projectId, id)));
        g = await loadSoftware(this.projectId);
      }
      const people = [
        ...g.mergers.map((m) => m.agent),
        ...g.candidates,
        ...g.pullRequests.flatMap((p) => [p.author, ...(p.merge ? [p.merge.by] : [])]),
        ...g.capabilityRequests.flatMap((c) => [c.author, c.agent]),
        ...g.repositoryRequests.map((r) => r.author),
      ];
      const missing = people.filter((a, i) => people.indexOf(a) === i && !this.names[a]);
      if (missing.length > 0) this.names = { ...this.names, ...(await namesOf(missing)) };
      this.#read = g;
      this.error = '';
      // A pull request this device's vote or close just approved tells its author (push).
      void tellApprovals(this.projectId, g).catch(() => {});
    } catch (e) {
      this.error = explain(e);
    }
  }

  open(mode: SoftwareMode, pr: SoftwarePullRequest | null = null): void {
    this.error = '';
    this.mode = mode;
    this.activeId = pr?.id ?? null;
  }

  close(): void {
    this.mode = null;
    this.activeId = null;
  }

  private async run(task: () => Promise<unknown>): Promise<boolean> {
    if (this.busy) return false;
    this.busy = true;
    try {
      await task();
      await this.load();
      return true;
    } catch (e) {
      this.error = explain(e);
      return false;
    } finally {
      this.busy = false;
    }
  }

  /** A platform moderator who isn't a member joins before recording a merge: the network
   * takes proposals from members only (ADR 0095). */
  submit(request: SoftwareRequest): Promise<boolean> {
    const join = 'Merge' in request && !this.governance?.canPropose;
    return this.run(async () => {
      if (join) await joinProject(this.projectId, true);
      await proposeSoftware(this.projectId, request);
    });
  }

  /** The vote open on `pr`: its own, or its recorded merge's (the confirmation). */
  vote(pr: SoftwarePullRequest, choice: 'Yes' | 'No'): void {
    const [project, proposal] = [this.projectId, votedProposal(pr)];
    heldVotes.hold({ project, proposal, choice, after: () => this.load() });
  }
}

/** Votes the tallies decide that no Outcome has closed yet. */
function settledOf(g: SoftwareGovernance): string[] {
  return [
    ...g.pullRequests.filter((p) => p.tally.settled).map(votedProposal),
    ...g.capabilityRequests.filter((c) => c.tally.settled).map((c) => c.id),
    ...g.repositoryRequests.filter((r) => r.tally.settled).map((r) => r.id),
  ];
}
