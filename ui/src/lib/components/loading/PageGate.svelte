<script lang="ts">
  import type { Snippet } from 'svelte';

  import Loading from './Loading.svelte';
  import { providePageHold, type Hold } from './pageHold.ts';

  /** Keeps a page (or a tab) out of sight, under the loading animation, until all of it is here
   * (ADR 0205). It is laid out meanwhile, so nothing moves when it shows. */
  let {
    closed,
    hold,
    note = false,
    root = $bindable(),
    children,
  }: {
    closed: boolean;
    hold: Hold;
    /** The server has just restarted. */
    note?: boolean;
    root?: HTMLElement | undefined;
    children: Snippet;
  } = $props();

  // svelte-ignore state_referenced_locally
  providePageHold(hold);
</script>

{#if closed}<Loading page {note} />{/if}
<div class="page-gate" class:closed bind:this={root} aria-busy={closed}>
  {@render children()}
</div>
