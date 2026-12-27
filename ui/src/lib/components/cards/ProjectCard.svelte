<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { FeedContext } from '#lib/domain/homeFeed.ts';
  import CardReport from '#lib/components/moderation/CardReport.svelte';
  import { modeAccent, takesSignals, type ProjectCard, type Stance } from '#lib/domain/projects.ts';

  import { resolve } from '$app/paths';

  import CardFacts from './CardFacts.svelte';
  import FeedActions from './FeedActions.svelte';
  import FeedCardTop from './FeedCardTop.svelte';
  import FeedSurface from './FeedSurface.svelte';
  import FundLine from './FundLine.svelte';
  import NextSession from './NextSession.svelte';
  import RepositoryRow from './RepositoryRow.svelte';
  import SignalStrip from './SignalStrip.svelte';

  /** web's public-feed ProjectCard (classes styled by styles/cards.css, `.project-card`). */
  interface Props {
    card: ProjectCard;
    onSignal: (next: Stance | null) => Promise<void>;
    /** Home's \"Maya Kim proposed this\" line. */
    context?: FeedContext | null;
    /** Pinned at the top of a channel's or community's feed. */
    pinned?: boolean;
  }

  let { card, onSignal, context = null, pinned = false }: Props = $props();

  const href = $derived(resolve('/projects/[id]', { id: card.id }));

  import '#lib/components/styles/cards.css';
</script>

<div class="project-card">
  <FeedSurface
    {context}
    {href}
    accent={modeAccent(card.mode)}
    contentRestricted={card.moderation === 'hidden'}
    covered={card.moderation === 'covered'}
  >
    <FeedCardTop
      picture={card.picture ?? null}
      tags={card.tags}
      stage={card.phase}
      mode={card.mode}
      createdAt={card.createdAt}
      updatedAt={card.lastActivityAt}
      distanceKm={card.distanceKm ?? null}
      {pinned}><CardReport {card} {href} /></FeedCardTop
    >
    <a class="title" href={resolve('/projects/[id]', { id: card.id })}>{card.title}</a>
    <p class="summary">{card.summary}</p>
    {#if card.latestUpdate}
      <p class="latest-summary">{t('Latest: {update}', { update: card.latestUpdate })}</p>
    {/if}
    <!-- The next session as a date tile, then the place and code as plain lines (option C + B). -->
    {#if card.nextActivity}<NextSession next={card.nextActivity} {href} />{/if}
    {#if card.fund}<FundLine fund={card.fund} {href} space={card.id} title={card.title} />{/if}
    <CardFacts place={card.locationLabel} target={href} />
    {#if card.subtype === 'software'}<RepositoryRow id={card.id} />{/if}
    <FeedActions
      commentHref={`${href}?tab=chat`}
      commentCount={card.commentCount}
      memberCount={card.members}
      shareHref={href}
      shareTitle={card.title}
    >
      <SignalStrip
        bare
        support={card.demand}
        oppose={card.opposition}
        mine={card.mine ?? null}
        disabled={!takesSignals(card.mode)}
        {onSignal}
      />
    </FeedActions>
  </FeedSurface>
</div>
