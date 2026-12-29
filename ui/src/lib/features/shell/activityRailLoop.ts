import { startVisibilityPoll } from '#lib/components/actions/visibilityPoll.ts';
import { myActivityRail } from '#lib/services/activityRail.ts';
import { clearRail, setRail } from '#lib/stores/activityRail.svelte.ts';

let refreshNow: (() => Promise<void>) | null = null;

/**
 * Keep the right rail's cards fresh while someone is signed in (web reloads its bootstrap
 * rail on focus and after changes): every 3 minutes, and at once when the rail opens. Each
 * round reads every project you're in, so it isn't run more often. A failed round keeps the
 * old cards.
 */
export function startActivityRail(): () => void {
  const refresh = async (): Promise<void> => {
    try {
      const rail = await myActivityRail();
      setRail(rail.items, rail.history, rail.calendar);
    } catch {
      // The next round tries again.
    }
  };
  refreshNow = refresh;
  void refresh();
  const stop = startVisibilityPoll(refresh, { activeMs: 180_000 });
  return () => {
    stop();
    refreshNow = null;
    clearRail();
  };
}

/** web's requestActivityRailRefresh: opening the rail reloads it. */
export const refreshActivityRail = async (): Promise<void> => refreshNow?.();
