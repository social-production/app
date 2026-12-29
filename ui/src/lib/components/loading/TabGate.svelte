<script lang="ts">
  import { onDestroy, untrack, type Snippet } from 'svelte';

  import PageGate from './PageGate.svelte';
  import { pageAround, pageHold, picturesDrawn } from './pageHold.ts';

  /**
   * A page's tabs: one opened for the first time stays out of sight, under the loading animation,
   * until all of it is here (ADR 0205). With the page itself it comes when that shows. `at` names
   * the tab on screen.
   */
  let { at, children }: { at: string; children: Snippet } = $props();

  const page = pageAround();
  const withPage = pageHold();
  const gate = page?.tab();
  let root = $state<HTMLElement>();
  if (gate) gate.drawn = () => picturesDrawn(root);

  let alone = $state(false);
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- bookkeeping, never rendered
  const seen = new Set<string>();
  let last = '';
  $effect.pre(() => {
    const tab = at;
    // The page opens anew: what is on screen of it comes with it.
    const withIt = !gate || !!page?.closed();
    untrack(() => {
      // Left before it was whole: its next opening waits for it again.
      if (gate?.closed) seen.delete(last);
      gate?.leave();
      if (withIt) seen.clear();
      last = tab;
      alone = !withIt && !seen.has(tab);
      seen.add(tab);
      if (alone) gate?.open();
    });
  });
  onDestroy(() => gate?.leave());
  const hold = () => (alone && gate ? gate.hold() : withPage());
</script>

<PageGate closed={alone && !!gate?.closed} {hold} bind:root>
  {@render children()}
</PageGate>
