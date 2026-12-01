<script lang="ts">
  import { getContext } from 'svelte';

  import SurfaceTypeLabel from '#lib/components/rail/SurfaceTypeLabel.svelte';
  import type { CharterMode } from '#lib/domain/projects.ts';
  import { SPACE_PICTURES, type SpacePictureOf } from '#lib/domain/scopes.ts';

  import { quoteSource } from './quoteSource.ts';

  /**
   * The small square that names a space on a comment or quoted card: its own picture when it
   * has one (ADR 0117; owner, 1 Dec), else its type's glyph.
   */
  let { mode, seed }: { mode: CharterMode; seed?: string | undefined } = $props();

  const source = quoteSource();
  const urlOf = getContext<SpacePictureOf | undefined>(SPACE_PICTURES);
  let hash = $state<string | null>(null);

  $effect(() => {
    hash = null;
    if (!seed || !source?.picture) return;
    void source.picture(seed, mode).then(
      (found) => (hash = found),
      () => (hash = null),
    );
  });

  const url = $derived(hash ? (urlOf?.(hash) ?? null) : null);
</script>

{#if url}
  <img class="space-glyph-picture" src={url} alt="" />
{:else}
  <SurfaceTypeLabel projectMode={mode} feedGlyph />
{/if}

<style>
  .space-glyph-picture {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
</style>
