<script lang="ts">
  import type { FeedContext } from '#lib/domain/homeFeed.ts';
  import CardReport from '#lib/components/moderation/CardReport.svelte';
  import { helpNext, localDateTime } from '#lib/domain/helpRequests.ts';
  import { cardCalendarHref } from '#lib/domain/myCalendar.ts';
  import { modeAccent, type ProjectCard, type Stance } from '#lib/domain/projects.ts';

  import { t } from '#lib/i18n/index.ts';

  import { resolve } from '$app/paths';

  import CardFacts from './CardFacts.svelte';
  import NextSession from './NextSession.svelte';
  import FeedActions from './FeedActions.svelte';
  import PostPhotos from './PostPhotos.svelte';
  import FeedCardTop from './FeedCardTop.svelte';
  import FeedSurface from './FeedSurface.svelte';
  import VoteStrip from './VoteStrip.svelte';

  /**
   * web's public-feed HelpRequestCard (styles/cards.css, `.help-request-card`): when and where,
   * the helpers as a next-session tile, votes and comments (ADR 0067). web's ⋮ report menu comes with moderation.
   */
  interface Props {
    card: ProjectCard;
    onSignal: (next: Stance | null) => Promise<void>;
    /** Home's \"Maya Kim proposed this\" line. */
    context?: FeedContext | null;
  }

  let { card, onSignal, context = null }: Props = $props();

  const href = $derived(resolve('/help-requests/[id]', { id: card.id }));
  const when = $derived(localDateTime(card.help?.neededAt ?? null));
  // Upcoming: the next-session tile carries the time and helpers; past: just the date.
  const next = $derived(helpNext(card.id, t('Help needed'), card.help));

  import '#lib/components/styles/cards.css';
</script>

<div class="help-request-card">
  <FeedSurface
    {context}
    {href}
    accent={modeAccent(card.mode)}
    contentRestricted={card.moderation === 'hidden'}
    covered={card.moderation === 'covered'}
  >
    <FeedCardTop
      tags={card.tags}
      stage=""
      mode={card.mode}
      createdAt={card.createdAt}
      updatedAt={card.lastActivityAt}
      distanceKm={card.distanceKm ?? null}><CardReport {card} {href} /></FeedCardTop
    >
    <a class="title" href={resolve('/help-requests/[id]', { id: card.id })}>{card.title}</a>
    <p class="body">{card.summary}</p>
    {#if card.moderation !== 'hidden' && card.moderation !== 'covered'}<PostPhotos
        post={card.id}
        postHref={href}
        caption={card.summary}
        commentCount={card.commentCount}
      />{/if}
    {#if next}<NextSession {next} {href} target={href} />{/if}
    <CardFacts
      when={next ? '' : when}
      whenHref={cardCalendarHref(card, card.help?.neededAt, href, 'Request')}
      place={card.locationLabel}
      target={href}
    />
    <FeedActions
      commentHref={`${href}?tab=chat`}
      commentCount={card.commentCount}
      shareHref={href}
      shareTitle={card.title}
      shareKind="help request"
    >
      <VoteStrip
        bare
        support={card.demand}
        oppose={card.opposition}
        mine={card.mine ?? null}
        {onSignal}
      />
    </FeedActions>
  </FeedSurface>
</div>
