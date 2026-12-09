<script lang="ts">
  import { scopeImageUrl } from '#lib/services/scopeImages.ts';

  /** A batch's photo as a small tile, or a tinted tile while it loads or when there's none. */
  let { photo, big = false }: { photo: string | null; big?: boolean } = $props();

  let url = $state<string | null>(null);
  $effect(() => {
    url = null;
    if (photo) void scopeImageUrl(photo).then((u) => (url = u));
  });
</script>

<span class="batch-pic" class:big aria-hidden="true">
  {#if url}<img src={url} alt="" />{/if}
</span>
