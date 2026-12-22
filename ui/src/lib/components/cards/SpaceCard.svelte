<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { FeedContext } from '#lib/domain/homeFeed.ts';
  import type { ProjectCard as Card, Stance } from '#lib/domain/projects.ts';

  import EventCard from './EventCard.svelte';
  import HelpRequestCard from './HelpRequestCard.svelte';
  import ProjectCard from './ProjectCard.svelte';
  import ThreadCard from './ThreadCard.svelte';
  import FoldedLine from '../chat/FoldedLine.svelte';

  /** web's PublicFeedCard: the card for a space's mode (project, event, help request, thread). */
  interface Props {
    card: Card;
    onSignal: (next: Stance | null) => Promise<void>;
    /** Home's "Maya Kim proposed this" line (ADR 0107). */
    context?: FeedContext | null;
    /** Pinned at the top of a channel's or community's feed. */
    pinned?: boolean;
    /** People you blocked: their posts fold away until you choose Show (ADR 0133). */
    blocked?: ReadonlySet<string> | undefined;
  }

  let { card, onSignal, context = null, pinned = false, blocked }: Props = $props();
</script>

<FoldedLine folded={!!blocked?.has(card.creator)} label={t('1 post from someone you blocked')}>
  {#if card.mode === 'help-request'}
    <HelpRequestCard {card} {onSignal} {context} />
  {:else if card.mode === 'thread'}
    <ThreadCard {card} {onSignal} {context} />
  {:else if card.mode === 'event'}
    <EventCard {card} {onSignal} {context} />
  {:else}
    <ProjectCard {card} {onSignal} {context} {pinned} />
  {/if}
</FoldedLine>
