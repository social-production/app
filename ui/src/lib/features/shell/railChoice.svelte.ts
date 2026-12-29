import { untrack } from 'svelte';

import { activityRail } from '#lib/stores/activityRail.svelte.ts';
import { pageGate } from '#lib/stores/pageGate.svelte.ts';

/**
 * The first desktop page opens with the activity rail when there is something to do in it, until
 * you toggle it yourself. Only with the page: opening later would move what you're reading, so
 * cards that come after that show in the rail's badge.
 */
export class RailChoice {
  made = false;

  /** Make it while the component starts. */
  constructor(hasWork: () => boolean, compact: () => boolean, open: () => void) {
    $effect(() => {
      if (this.made || compact() || !activityRail.loaded) return;
      this.made = true;
      if (hasWork() && untrack(() => pageGate.closed)) untrack(open);
    });
  }
}
