import { t } from '#lib/i18n/index.ts';
import type { FundItem } from '#lib/domain/assets.ts';
import {
  isPhaseChange,
  type Proposal,
  type ProposalKind,
  type VoteChoice,
} from '#lib/domain/governance.ts';
import type { Person } from '#lib/domain/people.ts';
import type { Plan, PlanBoard, PlanRating } from '#lib/domain/plans.ts';
import { proposalsAnswered } from '#lib/domain/heldAnswers.ts';
import { stageName } from '#lib/domain/phaseCopy.ts';
import { charterEdit, type CharterDraft, type Project, type Stance } from '#lib/domain/projects.ts';
import { isSoftwareProject } from '#lib/domain/software.ts';
import type { Importance, ProjectValue } from '#lib/domain/values.ts';
import { explain } from '#lib/services/errors.ts';
import { challengeCount, closeProposal, propose } from '#lib/services/governance.ts';
import { namesAsTheyCome, soFar, whoTheyAre } from '#lib/services/names.ts';
import { getPerson, myAgent } from '#lib/services/people.ts';
import { ratePlan as rate, submitPlan as submit } from '#lib/services/plans.ts';
import { joinProject, setSignal } from '#lib/services/projects.ts';
import { addValue, rateValue } from '#lib/services/values.ts';
import { pageFirst } from '#lib/services/priority.ts';
import { requireViewer } from '#lib/stores/authNotice.svelte.ts';
import { heldVotes } from '#lib/stores/heldVotes.svelte.ts';

import { readDetail, whoIsOn } from './detailReads.ts';
import { overHeld, withSignal, type HeldSignal } from './heldSignal.ts';
import { tellDecisions } from './outcomeNotices.ts';
import { keepPageCopy, showPageCopy } from './pageCopy.ts';
import { tellMembers } from './phaseNotice.ts';
import { SoftwareState } from '../software/softwareState.svelte.ts';

/** One project page: the project, its people and proposals, and the viewer's actions on it. */
export class DetailState {
  project = $state<Project>();
  #held: HeldSignal | null = null;
  members = $state<Person[]>([]);
  proposals = $state<Proposal[]>([]);
  plans = $state<PlanBoard>();
  values = $state<ProjectValue[]>([]);
  /** The fund under way that ends first, for the Details tab. */
  fund = $state<FundItem | null>(null);
  /** Display names by agent key (creator, members, proposers, update authors). */
  names = $state<Record<string, string>>({});
  /** Whether the viewer's votes count: everyone's do unless found to be a bot (ADR 0118). */
  viewerVotes = $state<boolean | null>(null);
  error = $state<string>();
  joining = $state(false);
  saving = $state(false);
  sheetMessage = $state<string>();

  /** A software project's pull requests and their votes (ADR 0086), read with the page. */
  readonly software: SoftwareState;
  constructor(readonly id: string) {
    this.software = new SoftwareState(id);
  }

  /** Leaving an event asks first (web's confirmEventMembershipToggle). */
  confirmingLeave = $state(false);

  get canPropose(): boolean {
    const p = this.project;
    // Organizer-controlled events take changes from organizers only (ADR 0061).
    const organized = p?.governance === 'organizer_controlled';
    return this.whole && !!p?.amMember && (!organized || p.amOrganizer);
  }

  /** Join at once; leaving always waits for the confirm dialog (owner, 2026-11-18: one tap
   * on the ⋯ menu's Leave took a member out of a project). */
  requestToggleJoin(): void {
    if (this.project?.amMember) {
      this.confirmingLeave = true;
      return;
    }
    void this.toggleJoin();
  }

  /** Open proposals, the viewer's unvoted ones first. */
  get openProposals(): Proposal[] {
    return proposalsAnswered(this.proposals, heldVotes.answers)
      .filter((p) => p.status === 'Open')
      .sort((a, b) => Number(!!a.myVote) - Number(!!b.myVote));
  }

  /** web's `hasOpenPhaseChangeVotes`: a move or return is still being decided. */
  get phaseVoteOpen(): boolean {
    return this.proposals.some((p) => p.status === 'Open' && isPhaseChange(p.kind));
  }

  /** Decisions whose count left members out, while a challenge still counts (ADR 0040). */
  get challengeable(): Proposal[] {
    return this.proposals.filter((p) => p.canChallenge);
  }

  phaseLabel = (id: string): string => t(stageName(this.project, id));
  /** First load (a new project may take seconds to arrive); a page seen before shows at once. */
  async open(): Promise<void> {
    await showPageCopy(this);
    for (let attempt = 1; ; attempt++) {
      try {
        await this.fetch();
        return;
      } catch (e) {
        if (attempt >= 15) {
          this.error = explain(e);
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }
  }

  /** Refresh after an action; failures show as the page's error. */
  async load(): Promise<void> {
    try {
      await this.fetch();
    } catch (e) {
      this.error = explain(e);
    }
  }

  /** Back in the app: read it again quietly; a failure leaves the page as it is. */
  check = (): void => void this.fetch().catch(() => undefined);

  private read = () => readDetail(this.id, this.showFirst, (fund) => (this.fund = fund));

  /** A page this device never read before: its project shows while the rest is on its way. */
  private showFirst = (project: Project): void => {
    if (this.project) return;
    this.project = project;
    void this.loadNames([project.creator, ...project.members]);
  };

  /** The votes and plans are here too, not only the project itself. */
  readonly whole = $derived(!!this.plans);

  private async fetch(): Promise<void> {
    let [project, proposals, plans, values] = await pageFirst(this.id, () => this.read());
    // A vote that decided a proposal may have been cast before the voter saw every other vote;
    // whoever loads the page next writes the Outcome (ADR 0033).
    const settled = project.amMember
      ? [
          ...proposals.filter((p) => p.settled).map((p) => p.id),
          ...plans.plans.filter((p) => p.tally.settled).map((p) => p.id),
        ]
      : [];
    if (settled.length > 0) {
      await Promise.all(settled.map((id) => closeProposal(this.id, id)));
      [project, proposals, plans, values] = await this.read();
    }
    [project, this.#held] = overHeld(project, this.#held);
    if (this.viewerVotes === null && project.amMember) void this.loadViewer();
    // The page shows as soon as the project is read; members' names fill in after.
    this.project = project;
    this.proposals = proposals;
    this.plans = plans;
    this.values = values;
    this.error = undefined;
    tellDecisions(this, settled, settled.length > 0);
    if (isSoftwareProject(project.charter)) void this.software.load();
    const named = this.loadNames(whoIsOn(project, proposals, plans, values));
    // Everyone is listed and the page is kept at once; one name can take a few seconds.
    this.members = soFar(project.members, this.members);
    keepPageCopy(this);
    this.members = await whoTheyAre(project.members, this.members);
    await named;
    keepPageCopy(this);
  }

  private async loadViewer(): Promise<void> {
    // Unknown standing shows no note.
    const me = await myAgent()
      .then(getPerson)
      .catch(() => null);
    if (me) this.viewerVotes = me.standing.level !== 'Paused';
  }

  private loadNames = (who: string[]) => namesAsTheyCome(who, (a, name) => (this.names[a] = name));

  async toggleJoin(): Promise<void> {
    if (!this.project || !requireViewer('Sign in to join this project.')) return;
    this.joining = true;
    try {
      await joinProject(this.id, !this.project.amMember);
      await this.load();
    } catch (e) {
      this.error = explain(e);
    } finally {
      this.joining = false;
    }
  }

  /** Guests see web's sign-in notice; the strip rolls back. */
  async signal(next: Stance | null): Promise<void> {
    const ask = t('Sign in to support this project.');
    if (!requireViewer(ask)) throw new Error(ask);
    await setSignal(this.id, next);
    if (this.project) [this.project, this.#held] = withSignal(this.project, next);
  }

  /** A vote waits for Undo before it goes (ADR 0190). */
  vote({ id: proposal }: Proposal, choice: VoteChoice): void {
    const after = () => this.load().then(() => tellDecisions(this, [proposal], false));
    heldVotes.hold({ project: this.id, proposal, choice, after });
  }

  /** web's ProposeEditSheet: only fields that change are proposed. Returns true when filed. */
  proposeEdit(draft: CharterDraft): Promise<boolean> {
    const c = this.project?.charter;
    if (!c) return Promise.resolve(false);
    const edit = charterEdit(draft, c);
    const same = !edit.title && !edit.description && !edit.location && !edit.picture && !edit.tags;
    if (same && !edit.cover) {
      this.sheetMessage = t('Nothing has changed.');
      return Promise.resolve(false);
    }
    return this.file({ Edit: edit });
  }

  proposeUpdate = (body: string): Promise<boolean> => this.file({ Update: { body } });

  proposeNextPhase(reason: string): Promise<boolean> {
    const next = this.project?.nextPhase;
    return next
      ? this.file({ Phase: { to: next.id, plan: null, reason } })
      : Promise.resolve(false);
  }

  /** Close this and continue its work as a new proposal (ADR 0106). True when filed. */
  proposeConvert = (reason: string): Promise<boolean> => this.file({ Convert: { reason } });

  /** web's return request (`revert-requests`). True when filed. */
  proposeReturn = (to: string, reason: string): Promise<boolean> =>
    this.file({ Return: { to, reason } });

  async challenge(proposal: string): Promise<void> {
    try {
      await challengeCount(this.id, proposal);
      await this.load();
    } catch (e) {
      this.error = explain(e);
    }
  }

  /** web's plan wizard submit. Returns true when filed. */
  submitPlan = (plan: Plan): Promise<boolean> => this.sheetWrite(() => submit(this.id, plan));

  /** web's AddValueSheet submit. Returns true when added. */
  addValue = (label: string): Promise<boolean> => this.sheetWrite(() => addValue(this.id, label));

  rateValue(value: string, importance: Importance): Promise<void> {
    return this.inTurn(() => rateValue(this.id, value, importance));
  }

  /** Ratings change the leader only, so the page refreshes quietly behind them. */
  ratePlan(plan: string, criterion: string, rating: PlanRating | null): Promise<void> {
    return this.inTurn(() => rate(this.id, plan, criterion, rating));
  }

  votePlan(proposal: string, choice: VoteChoice): void {
    const after = () => this.load().then(() => tellDecisions(this, [], true));
    heldVotes.hold({ project: this.id, proposal, choice, ready: () => this.writes, after });
  }

  // Quick taps (three ratings, then Yes) must not write to the chain at the same time: the
  // conductor refuses a write whose chain head moved underneath it. One write at a time.
  private writes: Promise<void> = Promise.resolve();

  private inTurn(write: () => Promise<unknown>): Promise<void> {
    this.writes = this.writes.then(async () => {
      try {
        await write();
        await this.load();
      } catch (e) {
        this.error = explain(e);
      }
    });
    return this.writes;
  }

  private file = (kind: ProposalKind): Promise<boolean> =>
    this.sheetWrite(() => propose(this.id, kind).then(() => tellMembers(this, kind)));

  /** A sheet's write: the page reloads after it; its error shows in the sheet. */
  private async sheetWrite(write: () => Promise<unknown>): Promise<boolean> {
    this.saving = true;
    this.sheetMessage = undefined;
    try {
      await write();
      await this.load();
      return true;
    } catch (e) {
      this.sheetMessage = explain(e);
      void this.load(); // the page may be behind, e.g. a move that already passed
      return false;
    } finally {
      this.saving = false;
    }
  }
}
