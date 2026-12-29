<script lang="ts">
  import { untrack, type Snippet } from 'svelte';

  import { page } from '$app/state';
  import PageGate from '#lib/components/loading/PageGate.svelte';
  import { picturesDrawn, providePageAround } from '#lib/components/loading/pageHold.ts';
  import { indexWait } from '#lib/stores/indexWait.svelte.ts';
  import { PageGate as Gate, pageGate } from '#lib/stores/pageGate.svelte.ts';

  import { pageAt } from './pageAt.ts';

  /** The page in the shell: out of sight until all of it is here (ADR 0205). */
  let { children }: { children: Snippet } = $props();

  let root = $state<HTMLElement>();
  providePageAround({ closed: () => pageGate.closed, tab: () => new Gate(true) });
  pageGate.drawn = () => picturesDrawn(root);

  const at = $derived(pageAt(page.url));
  // Before the page's own parts start reading, so that all they ask for is counted.
  $effect.pre(() => {
    const opened = at;
    untrack(() => pageGate.open(!!opened));
  });
</script>

<PageGate closed={pageGate.closed} hold={pageGate.hold} note={indexWait.on} bind:root>
  {@render children()}
</PageGate>
