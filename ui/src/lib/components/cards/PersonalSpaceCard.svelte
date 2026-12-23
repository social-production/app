<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { FeedContext } from '#lib/domain/homeFeed.ts';
  import type { ProjectCard, Stance } from '#lib/domain/projects.ts';

  import SkeletonRows from '#lib/components/loading/SkeletonRows.svelte';

  import PersonalPostCard from './PersonalPostCard.svelte';
  import { PHOTO_MODES, postPhotoSource, readyPosts, warmPostPhotos } from './postPhotoSource.ts';
  import SpaceCard from './SpaceCard.svelte';

  /**
   * A personal-feed item (Home's people you follow, a profile): posts keep their author row;
   * everything else is the Global row (Profiles and Comments mockups §1), with Home's
   * "Maya Kim proposed this" line when `context` is given.
   */
  interface Props {
    card: ProjectCard;
    onSignal: (next: Stance | null) => Promise<void>;
    context?: FeedContext | null;
    blocked?: ReadonlySet<string>;
    /** From this device's copy (ADR 0176): its text shows now, its photos once connected. */
    atOnce?: boolean;
  }

  let { card, onSignal, context = null, blocked, atOnce = false }: Props = $props();

  // A post paints once its photos are here, never its text first (owner, 2026-12-15).
  const source = postPhotoSource();
  // svelte-ignore state_referenced_locally
  let ready = $state(atOnce || !PHOTO_MODES.has(card.mode) || readyPosts.has(card.id));
  $effect(() => {
    if (ready) return;
    void warmPostPhotos(source, [card.id]).then(() => (ready = true));
  });
</script>

{#if !ready}
  <SkeletonRows count={1} />
{:else if card.mode === 'post'}
  <PersonalPostCard {card} authorName={card.creatorName || t('Unnamed')} {onSignal} />
{:else}
  <SpaceCard {card} {onSignal} {context} {blocked} />
{/if}
