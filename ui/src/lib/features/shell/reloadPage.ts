import { wakeAccount } from '#lib/services/awake.ts';
import { forgetRecentAnswers, readPageAgain } from '#lib/services/priority.ts';
import { inUse } from '#lib/stores/pageGate.svelte.ts';
import { renewPage } from '#lib/stores/returns.ts';

import { refreshActivityRail } from './activityRailLoop.ts';

/** The arrow turns at least this long, so it is seen, and never longer than a page may take. */
const SHORTEST_MS = 700;
const LONGEST_MS = 20_000;
const WAKE_MS = 5_000;
const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

/**
 * Pulled down (ADR 0206): everything the page asked for is asked again, not the whole app. The
 * page keeps what it shows until all the answers are here, then changes in one go. When one
 * doesn't come, or not in time, it stays as it was.
 */
export async function reloadPage(): Promise<void> {
  let over = false;
  const read = async (): Promise<void> => {
    // A server out of reach may leave this hanging; the page's own questions say so as well.
    await Promise.race([wakeAccount(), wait(WAKE_MS)]);
    // The calendar shows what the side panel read.
    if (location.pathname === '/calendar') {
      forgetRecentAnswers();
      await refreshActivityRail(true);
    }
    if (!(await readPageAgain())) return;
    // Not under a finger: the next pull, or a tap, may have begun.
    while (inUse() && !over) await wait(100);
    if (!over) await renewPage();
  };
  await Promise.all([wait(SHORTEST_MS), Promise.race([read(), wait(LONGEST_MS)])])
    .catch(() => undefined)
    .finally(() => (over = true));
}
