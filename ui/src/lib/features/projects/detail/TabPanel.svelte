<script lang="ts">
  import type { Snippet } from 'svelte';

  /** A detail tab's panel that stays mounted while hidden (its state survives switching). */
  interface Props {
    shown: boolean;
    className?: string;
    children: Snippet;
  }

  let { shown, className = '', children }: Props = $props();
</script>

<div
  class={`tab-panel ${className}`}
  class:tab-panel-hidden={!shown}
  hidden={!shown}
  inert={!shown}
>
  {@render children()}
</div>
