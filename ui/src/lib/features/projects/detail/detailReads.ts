import { LIVE_STAGES, type FundItem } from '#lib/domain/assets.ts';
import type { Proposal } from '#lib/domain/governance.ts';
import type { PlanBoard } from '#lib/domain/plans.ts';
import type { Project } from '#lib/domain/projects.ts';
import type { ProjectValue } from '#lib/domain/values.ts';
import { projectFunds } from '#lib/services/assets.ts';
import { listProposals } from '#lib/services/governance.ts';
import { linkVotesWaiting } from '#lib/services/links.ts';
import { askForPictures } from '#lib/services/pictures.ts';
import { listPlans } from '#lib/services/plans.ts';
import { getProject } from '#lib/services/projects.ts';
import { listValues } from '#lib/services/values.ts';

/** What a removed project has left (ADR 0184). The copy this device kept is replaced by it. */
const NOTHING: [Proposal[], PlanBoard, ProjectValue[]] = [
  [],
  {
    plans: [],
    openKind: null,
    openKinds: [],
    gate: null,
    gateLeader: null,
    members: 0,
    required: 0,
  },
  [],
];

/** The fund under way that ends first, or null when there is none. */
async function liveFund(id: string): Promise<FundItem | null> {
  const live = (await projectFunds(id)).filter((f) => LIVE_STAGES.includes(f.stage));
  return live.sort((a, b) => a.deadline - b.deadline)[0] ?? null;
}

/** Everything the Details tab shows, asked for at once. A fund that can't be read is left out. */
export async function readDetail(id: string) {
  const project = getProject(id);
  const others = Promise.all([listProposals(id), listPlans(id), listValues(id)]);
  others.catch(() => undefined); // awaited below, unless the project turns out to be removed
  const fund = liveFund(id).catch(() => null);
  const read = await project;
  if (read.charter) askForPictures(read.charter);
  // The Links tab's number; the page itself asks for it once it is drawn.
  if (read.amMember) void linkVotesWaiting(id).catch(() => undefined);
  const [proposals, plans, values] = read.removed ? NOTHING : await others;
  return { project: read, proposals, plans, values, fund: await fund };
}

/** Everyone a project page names. */
export const whoIsOn = (
  project: Project,
  proposals: Proposal[],
  plans: PlanBoard,
  values: ProjectValue[],
): string[] => [
  ...project.members,
  project.creator,
  ...proposals.map((p) => p.author),
  ...plans.plans.map((p) => p.author),
  ...values.map((v) => v.author),
  ...project.updates.map((u) => u.author),
];
