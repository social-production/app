import type { PhaseMenuItem } from '#lib/components/governance/PhaseMenu.svelte';

/** What a collective service's requests add to the Take part dock's + (approved mockup,
 * 2026-12-09), and the Requests tab's count, for the Activity phase's calendar and tabs. */
export const requestsDock = $state<{ adds: PhaseMenuItem[]; count: number }>({
  adds: [],
  count: 0,
});
