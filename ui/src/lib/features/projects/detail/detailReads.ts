import { LIVE_STAGES, type FundItem } from '#lib/domain/assets.ts';
import type { Proposal } from '#lib/domain/governance.ts';
import type { PlanBoard } from '#lib/domain/plans.ts';
import type { Project } from '#lib/domain/projects.ts';
import type { ProjectValue } from '#lib/domain/values.ts';
import { projectFunds } from '#lib/services/assets.ts';
import { listProposals } from '#lib/services/governance.ts';
import { listPlans } from '#lib/services/plans.ts';
import { getProject } from '#lib/services/projects.ts';
import { listValues } from '#lib/services/values.ts';

/** The most a slow fund may hold back the rest of the page, once that is here. */
const FUND_WAIT_MS = 1_500;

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

/**
 * Everything the Details tab shows, asked for at once. The fund goes to `onFund` as it comes,
 * and the rest waits a moment for it, so its row doesn't push in later (owner, 23 Dec 2026).
 * The project itself goes to `onProject` as it comes: a page never opened here shows it at once
 * instead of waiting for the votes and plans too (ADR 0193).
 */
export async function readDetail(
  id: string,
  onProject: (project: Project) => void,
  onFund: (fund: FundItem | null) => void,
) {
  const project = getProject(id);
  project.then(onProject, () => undefined); // a failure is thrown below
  const others = Promise.all([listProposals(id), listPlans(id), listValues(id)]);
  others.catch(() => undefined); // awaited below, unless the project turns out to be removed
  // Asked last: a new phone prepares code in the order it is asked for, and the text needs none of
  // the fund's. A fund that can't be read leaves the row as it was.
  const fund = liveFund(id).then(onFund, () => undefined);
  const read = await project;
  const [proposals, plans, values] = read.removed ? NOTHING : await others;
  const rest = [read, proposals, plans, values] as const;
  await Promise.race([fund, new Promise((done) => setTimeout(done, FUND_WAIT_MS))]);
  return rest;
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
