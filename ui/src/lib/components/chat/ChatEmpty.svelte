<script lang="ts">
  import Loading from '#lib/components/loading/Loading.svelte';

  /** A chat with no messages: its empty line, or the loading mark (no copy yet). */
  let { copy }: { copy: string } = $props();
</script>

{#if copy}
  <div class="empty-state">{copy}</div>
{:else}
  <Loading />
{/if}
