<script lang="ts">
  import type { Snippet } from 'svelte';

  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';

  /** One way to help (drawing "Helping the network"): what it does, and whether it's on. */
  interface Props {
    icon: string;
    title: string;
    text: string;
    state: string;
    on: boolean;
    children?: Snippet;
  }

  let { icon, title, text, state, on, children }: Props = $props();
</script>

<article class="net-card help-card">
  <div class="help-head">
    <span class="help-tile" aria-hidden="true"><ToolbarIcon name={icon} /></span>
    <div class="help-copy">
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
    <span class="help-pill" class:on>{state}</span>
  </div>
  {@render children?.()}
</article>
