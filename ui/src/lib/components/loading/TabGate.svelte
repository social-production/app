<script lang="ts">
  import { untrack, type Snippet } from 'svelte';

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
  $effect.pre(() => {
    const tab = at;
    untrack(() => {
      const first = !seen.has(tab);
      seen.add(tab);
      if (!first || !gate || page?.closed()) return;
      alone = true;
      gate.open(tab);
    });
  });
  const hold = () => (alone && gate ? gate.hold() : withPage());
</script>

<PageGate closed={alone && !!gate?.closed} {hold} bind:root>
  {@render children()}
</PageGate>
