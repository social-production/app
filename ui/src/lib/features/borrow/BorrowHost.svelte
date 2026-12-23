<script lang="ts">
  import type { AssetItem } from '#lib/domain/assets.ts';
  import { requireViewer } from '#lib/stores/authNotice.svelte.ts';

  import BorrowSheet from './BorrowSheet.svelte';

  /** An item's Borrow button (`sp:borrow` from ThingSheet) opens here, over whatever page it is
   * on: the Commons page or a project's Commons tab (owner, 23 Dec 2026). */
  let asked = $state<{ thing: AssetItem; manager: string } | null>(null);

  $effect(() => {
    const hear = (e: Event) => {
      if (requireViewer()) asked = (e as CustomEvent<{ thing: AssetItem; manager: string }>).detail;
    };
    window.addEventListener('sp:borrow', hear);
    return () => window.removeEventListener('sp:borrow', hear);
  });
</script>

{#if asked}
  <BorrowSheet thing={asked.thing} manager={asked.manager} onClose={() => (asked = null)} />
{/if}
