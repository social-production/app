<script lang="ts">
  import type { BorrowAsk } from '#lib/services/borrow.ts';
  import { requireViewer } from '#lib/stores/authNotice.svelte.ts';
  import { connection } from '#lib/stores/connection.svelte.ts';

  import BorrowSheet from './BorrowSheet.svelte';

  /** The one borrowing form, over whatever page it is asked for on (`sp:borrow`): an item's Borrow
   * button (ThingSheet) or a project's (its Commons tab). */
  let asked = $state.raw<BorrowAsk | null>(null);

  $effect(() => {
    const hear = (e: Event) => {
      // Still connecting (a page shown from this device's copy): it opens, and waits inside.
      const guest = connection.current.status === 'signed-out';
      if (!guest || requireViewer()) asked = (e as CustomEvent<BorrowAsk>).detail;
    };
    window.addEventListener('sp:borrow', hear);
    return () => window.removeEventListener('sp:borrow', hear);
  });
</script>

{#if asked}
  <BorrowSheet {...asked} onClose={() => (asked = null)} />
{/if}
