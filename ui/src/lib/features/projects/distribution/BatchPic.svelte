<script lang="ts">
  import { scopeImageUrl } from '#lib/services/scopeImages.ts';

  /** A batch's photo as a small tile; a crate drawn in the brand colour when there's none, or
   * while it loads. `file` previews a photo picked in the form before it's saved. */
  let {
    photo = null,
    file = null,
    big = false,
  }: { photo?: string | null; file?: File | null; big?: boolean } = $props();

  let url = $state<string | null>(null);
  $effect(() => {
    url = null;
    if (file) {
      const u = URL.createObjectURL(file);
      url = u;
      return () => URL.revokeObjectURL(u);
    }
    if (photo) void scopeImageUrl(photo).then((u) => (url = u));
  });
</script>

<span class="batch-pic" class:big aria-hidden="true">
  {#if url}
    <img src={url} alt="" />
  {:else}
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
      <path d="M3 9h18l-2 11H5L3 9Z" stroke-linejoin="round" />
      <path d="M8 9a4 4 0 0 1 8 0M9 13v4M15 13v4M12 13v4" stroke-linecap="round" />
    </svg>
  {/if}
</span>
