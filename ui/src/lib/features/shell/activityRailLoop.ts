import { startVisibilityPoll } from '#lib/components/actions/visibilityPoll.ts';
import { myActivityRail } from '#lib/services/activityRail.ts';
import { activityRail, clearRail, setRail } from '#lib/stores/activityRail.svelte.ts';

/** Read the rail's cards and the calendar now; a failed read keeps the old ones. The calendar on
 * screen (`page`) waits for nothing in the background. */
export async function refreshActivityRail(page = false): Promise<void> {
  const { viewer } = activityRail;
  if (!viewer) return;
  try {
    const rail = await myActivityRail(page);
    // Signed out, or in as somebody else, meanwhile.
    if (activityRail.viewer === viewer) setRail(rail.items, rail.history, rail.calendar);
  } catch {
    // The next round tries again.
  }
}

/**
 * Keep the right rail's cards fresh while someone is signed in (web reloads its bootstrap
 * rail on focus and after changes): every 3 minutes, and at once when the rail opens. Each
 * round reads every project you're in, so it isn't run more often.
 */
export function startActivityRail(): () => void {
  void refreshActivityRail();
  const stop = startVisibilityPoll(() => refreshActivityRail(), { activeMs: 180_000 });
  return () => {
    stop();
    clearRail();
  };
}
