<script lang="ts">
  import { cardModeration, itemLabelOf } from '#lib/domain/moderation.ts';
  import type { ProjectCard } from '#lib/domain/projects.ts';

  import { cardPins } from '#lib/components/cards/cardPins.ts';
  import { t } from '#lib/i18n/index.ts';

  import ReportControl from './ReportControl.svelte';

  /** web's ReportControl on a feed card: the index's state, the card's author and link. */
  let { card, href = null }: { card: ProjectCard; href?: string | null } = $props();

  // In a channel's or community's feed: Pin or Unpin (ADR 0129).
  const pins = cardPins();
  const pin = $derived(
    pins
      ? {
          label: pins.pinned(card.id) ? t('Unpin') : t('Pin'),
          run: () => pins.toggle(card.id),
        }
      : null,
  );

  const copyUrl = $derived(
    href && typeof window !== 'undefined' ? `${location.origin}${href}` : '',
  );
</script>

<ReportControl
  id={card.id}
  itemLabel={itemLabelOf(card.mode)}
  known={cardModeration(card.moderation)}
  owner={card.creator}
  {copyUrl}
  {pin}
/>
