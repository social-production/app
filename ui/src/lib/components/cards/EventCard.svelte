<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { FeedContext } from '#lib/domain/homeFeed.ts';
  import CardReport from '#lib/components/moderation/CardReport.svelte';
  import { localDateTime } from '#lib/domain/helpRequests.ts';
  import { usualLine } from '#lib/domain/meetupSchedule.ts';
  import { cardCalendarHref } from '#lib/domain/myCalendar.ts';
  import { modeAccent, type ProjectCard, type Stance } from '#lib/domain/projects.ts';

  import { resolve } from '$app/paths';

  import CardFacts from './CardFacts.svelte';
  import FeedActions from './FeedActions.svelte';
  import FeedCardTop from './FeedCardTop.svelte';
  import FeedSurface from './FeedSurface.svelte';
  import FundLine from './FundLine.svelte';
  import NextSession from './NextSession.svelte';
  import SignalStrip from './SignalStrip.svelte';

  /**
   * web's public-feed EventCard (styles/cards.css, `.event-card`). An event is a listing with
   * mode "event" (ADR 0057); its leading plan's start time and place sit on their own rows.
   */
  interface Props {
    card: ProjectCard;
    onSignal: (next: Stance | null) => Promise<void>;
    /** Home's \"Maya Kim proposed this\" line. */
    context?: FeedContext | null;
  }

  let { card, onSignal, context = null }: Props = $props();

  const href = $derived(resolve('/events/[id]', { id: card.id }));
  const closed = $derived(card.phase === 'Closed');
  const when = $derived(
    card.usualAt ? usualLine(card.usualAt) : localDateTime(card.scheduledAt ?? null),
  );

  import '#lib/components/styles/cards.css';
</script>

<div class="event-card">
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
      meetup={card.subtype === 'meetup'}
      createdAt={card.createdAt}
      updatedAt={card.lastActivityAt}
      distanceKm={card.distanceKm ?? null}><CardReport {card} {href} /></FeedCardTop
    >
    <a class="title" href={resolve('/events/[id]', { id: card.id })}>{card.title}</a>
    <p class="body">{card.summary}</p>
    {#if card.latestUpdate}
      <p class="latest-summary">{t('Latest: {update}', { update: card.latestUpdate })}</p>
    {/if}
    {#if card.nextActivity}<NextSession next={card.nextActivity} {href} />{/if}
    {#if card.fund}<FundLine fund={card.fund} {href} space={card.id} title={card.title} />{/if}
    <CardFacts
      {when}
      whenHref={card.usualAt ? '' : cardCalendarHref(card, card.scheduledAt, href, 'Event')}
      place={card.locationLabel}
      target={href}
    />
    <FeedActions
      commentHref={`${href}?tab=chat`}
      commentCount={card.commentCount}
      memberCount={card.members}
      shareHref={href}
      shareTitle={card.title}
      shareKind="event"
    >
      <SignalStrip
        bare
        support={card.demand}
        oppose={card.opposition}
        mine={card.mine ?? null}
        disabled={closed}
        {onSignal}
      />
    </FeedActions>
  </FeedSurface>
</div>
