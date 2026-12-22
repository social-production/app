import { onIndexWait } from '#lib/holo/index.ts';

/** True while a feed or map read waits for a node that has just started. */
export const indexWait = $state({ on: false });

onIndexWait((waiting) => {
  indexWait.on = waiting;
});
