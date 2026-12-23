import { LIVE_STAGES, type FundItem } from '#lib/domain/assets.ts';
import { projectFunds } from '#lib/services/assets.ts';
import { listProposals } from '#lib/services/governance.ts';
import { listPlans } from '#lib/services/plans.ts';
import { getProject } from '#lib/services/projects.ts';
import { listValues } from '#lib/services/values.ts';

/** The most a slow fund may hold back the rest of the page, once that is here. */
const FUND_WAIT_MS = 1_500;

/** The fund under way that ends first, or null when there is none. */
async function liveFund(id: string): Promise<FundItem | null> {
  const live = (await projectFunds(id)).filter((f) => LIVE_STAGES.includes(f.stage));
  return live.sort((a, b) => a.deadline - b.deadline)[0] ?? null;
}

/**
 * Everything the Details tab shows, asked for at once. The fund goes to `onFund` as it comes,
 * and the rest waits a moment for it, so its row doesn't push in later (owner, 23 Dec 2026).
 */
export async function readDetail(id: string, onFund: (fund: FundItem | null) => void) {
  // A fund that can't be read leaves the row as it was.
  const fund = liveFund(id).then(onFund, () => undefined);
  const rest = await Promise.all([
    getProject(id),
    listProposals(id),
    listPlans(id),
    listValues(id),
  ]);
  await Promise.race([fund, new Promise((done) => setTimeout(done, FUND_WAIT_MS))]);
  return rest;
}
