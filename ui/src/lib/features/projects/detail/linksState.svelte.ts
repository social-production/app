import { t } from '#lib/i18n/index.ts';
import type { VoteChoice } from '#lib/domain/governance.ts';
import {
  allRequests,
  type LinkSide,
  type LinksFrame,
  type ProjectLink,
} from '#lib/domain/links.ts';
import { linksAnswered } from '#lib/domain/heldAnswers.ts';
import type { Project } from '#lib/domain/projects.ts';
import { explain } from '#lib/services/errors.ts';
import { listLinks, proposeLink, proposeSever, searchProjects } from '#lib/services/links.ts';
import { getPerson } from '#lib/services/people.ts';
import { heldVotes } from '#lib/stores/heldVotes.svelte.ts';

/** The Links tab of one project (ADR 0042): read when the tab first opens, as on web. */
export class LinksState {
  #read = $state.raw<LinksFrame>();
  /** With your own votes, also those the network doesn't show yet (reads lag after a write). */
  readonly frame = $derived(linksAnswered(this.#read, heldVotes.answers));
  names = $state<Record<string, string>>({});
  error = $state<string>();
  /** The link or request an action is running for. */
  pendingId = $state<string | null>(null);
  saving = $state(false);
  composerMessage = $state<string>();

  constructor(private readonly project: () => Project | undefined) {}

  async load(): Promise<void> {
    const here = this.project();
    if (!here) return;
    try {
      const frame = await listLinks(here);
      const all = allRequests(frame);
      const missing = all
        .map((r) => r.proposedBy)
        .filter((a, i, list) => list.indexOf(a) === i && !(a in this.names));
      const people = await Promise.all(missing.map(getPerson));
      const names = { ...this.names };
      for (const p of people) names[p.agent] = p.profile?.name ?? t('Unnamed');
      this.names = names;
      this.#read = frame;
      this.error = undefined;
    } catch (e) {
      this.error = explain(e);
    }
  }

  search = (q: string) => searchProjects(q, this.project()?.id ?? '');

  /** web's "Create link vote". Returns true when filed in both projects. */
  async propose(targetId: string, summary: string): Promise<boolean> {
    const here = this.project();
    if (!here) return false;
    const open = this.frame?.pending.some((r) => r.target.id === targetId);
    const linked = this.frame?.active.some((l) => l.create.target.id === targetId);
    if (open || linked) {
      this.composerMessage = linked
        ? t('An active link already exists between these records.')
        : t('A link vote with that project is already open.');
      return false;
    }
    this.saving = true;
    this.composerMessage = undefined;
    try {
      await proposeLink(here, targetId, summary);
      await this.load();
      return true;
    } catch (e) {
      this.composerMessage = explain(e);
      return false;
    } finally {
      this.saving = false;
    }
  }

  sever(link: ProjectLink): Promise<void> {
    const here = this.project();
    return here ? this.run(link.id, () => proposeSever(here, link)) : Promise.resolve();
  }

  /** A vote on one side's half, in that side's project; it waits for Undo first (ADR 0190). */
  vote(side: LinkSide, choice: VoteChoice): void {
    if (!side.half) return;
    const { projectId: project } = side;
    heldVotes.hold({ project, proposal: side.half.id, choice, after: () => this.load() });
  }

  private async run(id: string, action: () => Promise<void>): Promise<void> {
    this.pendingId = id;
    try {
      await action();
      await this.load();
    } catch (e) {
      this.error = explain(e);
    } finally {
      this.pendingId = null;
    }
  }
}
