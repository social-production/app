<script lang="ts">
  import type { FundItem } from '#lib/domain/assets.ts';
  import { isNetworkSoftware } from '#lib/domain/software.ts';
  import { locale, msg, plural, t } from '#lib/i18n/index.ts';
  import PersonName from '#lib/components/people/PersonName.svelte';
  import AvatarBadge from '#lib/components/icons/AvatarBadge.svelte';
  import DetailFacts from '#lib/components/detail/DetailFacts.svelte';
  import FactRow from '#lib/components/detail/FactRow.svelte';
  import PlaceFact from '#lib/components/detail/PlaceFact.svelte';
  import FeedCardTop from '#lib/components/cards/FeedCardTop.svelte';
  import FoldedText from '#lib/components/cards/FoldedText.svelte';
  import ReportControl from '#lib/components/moderation/ReportControl.svelte';
  import RestrictionNotice from '#lib/components/moderation/RestrictionNotice.svelte';
  import { isHidden, type Moderation } from '#lib/domain/moderation.ts';
  import { zoneOf } from '#lib/domain/activityTime.ts';
  import { scheduleBounds, scheduleLine } from '#lib/domain/eventSchedule.ts';
  import { calendarHref } from '#lib/domain/myCalendar.ts';
  import type { PlanBoard } from '#lib/domain/plans.ts';
  import { NAME_COMING, namesLine } from '#lib/domain/people.ts';
  import type { Charter, Project } from '#lib/domain/projects.ts';
  import { relativeTime } from '#lib/domain/time.ts';

  import { resolve } from '$app/paths';

  import PhotoViewer from '#lib/components/overlay/PhotoViewer.svelte';

  import { ScopeArt } from '../scopes/scopeArt.svelte.ts';
  import SpaceArtHeader from './SpaceArtHeader.svelte';
  import DetailFund from './DetailFund.svelte';
  import PrivateRow from './PrivateRow.svelte';
  import ProducedFact from '../distribution/ProducedFact.svelte';
  import { producedRequest } from '../distribution/openProduced.svelte.ts';

  /**
   * A project's or event's Details tab (Plan, Phase and Feedback Screens, 1): the channel
   * header, the title, who started it and when, the date (events), the place as a row that
   * opens the app's map, the description folded after about six lines (tags live only in the header, owner 17 Nov),
   * the latest update in its own soft block, and for an event the faces of who is going.
   * An event shows its leading plan's time and place, as web-backend copies them onto the
   * event (`_sync_event_schedule_from_leading_plan`).
   */
  interface Props {
    project: Project;
    charter: Charter;
    plans: PlanBoard | undefined;
    fund: FundItem | null;
    names: Record<string, string>;
    /** web's ReportControl in the header (ADR 0071). */
    moderation: Moderation;
    onModeration: (next: Moderation) => void;
    /** Opens the member list (the "N going" / "N members" row). */
    onMembers?: () => void;
    /** Opens Take part (the phase row). */
    onPhase?: () => void;
  }

  let {
    project,
    charter,
    plans,
    fund,
    names,
    moderation,
    onModeration,
    onMembers,
    onPhase,
  }: Props = $props();

  // The cover and picture open full screen, zoomable, and step between each other (owner,
  // 2026-11-24).
  const art = new ScopeArt();
  $effect(() => {
    void art.show(charter.picture, charter.cover);
  });
  const shots = $derived([art.pictureUrl, art.coverUrl].filter((u): u is string => !!u));
  let viewing = $state<number | null>(null);
  const openShot = (url: string | null): void => {
    const at = url ? shots.indexOf(url) : -1;
    if (at >= 0) viewing = at;
  };

  const event = $derived(charter.mode === 'event');
  const leading = $derived(
    plans?.plans.find((p) => p.plan.kind === 'Event' && p.leader === 'Leading' && p.approved)?.plan,
  );
  const dateHref = $derived.by(() => {
    const b = leading?.schedule ? scheduleBounds(leading.schedule) : null;
    if (!b) return '';
    const here = typeof location === 'undefined' ? '' : location.pathname;
    return calendarHref({
      id: charter.title,
      title: charter.title,
      at: b.start,
      end: b.end,
      href: here,
      kicker: event ? msg('Event') : t('Project'),
    });
  });
  const timeLabel = $derived(leading?.schedule ? scheduleLine(leading.schedule, zoneOf) : '');
  const place = $derived((leading?.location || charter.location_label).trim());
  /** The charter's own spot, when the place shown is the charter's: the map opens there. */
  const spot = $derived(
    !leading?.location && charter.place?.latitude != null && charter.place.longitude != null
      ? { latitude: charter.place.latitude, longitude: charter.place.longitude }
      : null,
  );
  const update = $derived(project.updates[0] ?? null);
  /** web strips a leading "Update:" so the line doesn't say it twice. */
  const latest = $derived(update?.body.replace(/^\s*update:\s*/i, '') ?? null);
  const author = $derived(names[project.creator] ?? NAME_COMING);
  const started = $derived(
    new Date(project.createdAt / 1000).toLocaleDateString(locale(), {
      day: 'numeric',
      month: 'short',
    }),
  );
  const going = $derived(project.members.slice(0, 3));
  const count = $derived(project.members.length);
  const peopleTitle = $derived(
    event ? t('{n} going', { n: count }) : `${plural(count, '{n} member', '{n} members')}`,
  );
  const peopleLine = $derived(
    namesLine(
      project.members.slice(0, 2).map((a) => names[a] ?? NAME_COMING),
      count,
    ),
  );
  const phase = $derived(project.phases.find((p) => p.id === project.phase)?.label ?? '');
  const planCount = $derived(plans?.plans.length ?? 0);
  const phaseLine = $derived(planCount > 0 ? `${plural(planCount, '{n} plan', '{n} plans')}` : '');
</script>

{#snippet facts()}
  <DetailFacts>
    {#if project.lineage.continues}
      <FactRow
        icon="lineage"
        title={t('A converted project')}
        sub={t('Continues the work of')}
        href={resolve('/projects/[id]', { id: project.lineage.continues })}
      />
    {/if}
    {#if timeLabel}
      <FactRow
        icon="when"
        title={timeLabel}
        sub={dateHref ? t('Show in my calendar') : ''}
        {...dateHref ? { href: dateHref } : {}}
      />
    {/if}
    <PlaceFact {place} {spot} />
    {#if count > 0}
      <FactRow
        icon="people"
        title={peopleTitle}
        sub={peopleLine}
        label={plural(count, '{n} member', '{n} members')}
        onclick={() => onMembers?.()}
      >
        {#snippet aside()}
          {#each going as agent (agent)}<AvatarBadge
              size="sm"
              name={names[agent] ?? ''}
              {agent}
            />{/each}
        {/snippet}
      </FactRow>
    {/if}
    {#if !event && phase}
      <FactRow
        icon="phase"
        title={t('{phase} phase', { phase: t(phase) })}
        sub={phaseLine}
        onclick={() => onPhase?.()}
      />
    {/if}
    {#if project.phase === 'phase-5'}
      <ProducedFact
        project={project.id}
        onOpen={() => ((producedRequest.open = true), onPhase?.())}
      />
    {/if}
    <DetailFund {fund} project={project.id} title={charter.title} />
  </DetailFacts>
{/snippet}

<div class="project-overview">
  <div class="context-panel">
    <div class="space-head" class:has-cover={!!charter.cover && !art.coverGone}>
      <SpaceArtHeader
        cover={art.coverGone ? null : charter.cover}
        url={art.coverUrl}
        onOpen={() => openShot(art.coverUrl)}
      />
      <FeedCardTop
        picture={charter.picture ?? null}
        onPicture={art.pictureUrl ? () => openShot(art.pictureUrl) : undefined}
        mode={charter.mode}
        meetup={charter.subtype === 'meetup'}
        tags={charter.tags}
        stage={project.stage}
        isPrivate={project.audience !== 'public'}
        createdAt={project.createdAt}
      >
        <ReportControl
          id={project.id}
          itemLabel={event ? msg('event') : msg('project')}
          {moderation}
          owner={project.creator}
          copyUrl={`${location.origin}${location.pathname}`}
          onChange={onModeration}
        />
      </FeedCardTop>
    </div>
    <div class="heading overview-heading">
      <RestrictionNotice active={isHidden(moderation)}>
        <h1>{charter.title}</h1>
      </RestrictionNotice>
      {#if isNetworkSoftware(charter.mode, charter.title, charter.tags)}
        <!-- ADR 0126: nobody started it; it came with the network. -->
        <p class="detail-by"><span>{t('Created with the network')} · {started}</span></p>
      {:else}
        <p class="detail-by">
          <AvatarBadge size="sm" name={author} agent={project.creator} />
          <span>
            {event ? t('Organized by') : t('Started by')}
            <a href={resolve('/profile/[agent]', { agent: project.creator })}
              ><PersonName name={author} /></a
            >
            · {started}
          </span>
        </p>
      {/if}
      <PrivateRow {project} />
      {@render facts()}
      {#if charter.description.trim()}
        <FoldedText text={charter.description} className="overview-copy" />
      {/if}
      {#if update && latest !== null}
        <div class="overview-update">
          <small>{t('Latest update')} · {relativeTime(update.at)}</small>
          {latest}
        </div>
      {/if}
    </div>
  </div>
</div>

{#if viewing !== null}
  <PhotoViewer
    url={shots[viewing] ?? null}
    alt={viewing === shots.indexOf(art.coverUrl ?? '') ? t('Cover') : t('Picture')}
    index={viewing}
    count={shots.length}
    onStep={(d) => (viewing = (viewing ?? 0) + d)}
    onClose={() => (viewing = null)}
  />
{/if}
