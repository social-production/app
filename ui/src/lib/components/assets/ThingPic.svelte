<script lang="ts">
  import CategoryIcon from './CategoryIcon.svelte';

  /** A commons item's own photo, or the picture for its kind while it has none (approved drawing
   * "A project's Commons tab", 24 Dec 2026). `big` shows only the photo, across a popup. */
  interface Props {
    category: string | null | undefined;
    /** The photo's hash. */
    photo?: string | null | undefined;
    /** Finds the photo's address (`scopeImageUrl`). */
    load?: ((hash: string) => Promise<string | null>) | undefined;
    big?: boolean;
  }
  let { category, photo, load, big = false }: Props = $props();

  let url = $state<string | null>(null);
  $effect(() => {
    url = null;
    if (!photo || !load) return;
    const wanted = photo;
    load(wanted).then(
      (found) => wanted === photo && (url = found),
      () => undefined,
    );
  });
</script>

{#if url}
  <img class="thing-photo" class:big src={url} alt="" />
{:else if !big}
  <CategoryIcon {category} />
{/if}
