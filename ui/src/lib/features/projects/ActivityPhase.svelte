<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import SkeletonRows from '#lib/components/loading/SkeletonRows.svelte';
  import ActivityAgenda from '#lib/components/activities/ActivityAgenda.svelte';
  import ActivityCalendar from '#lib/components/activities/ActivityCalendar.svelte';
  import ActivityHistory from '#lib/components/activities/ActivityHistory.svelte';
  import ActivityWizard from '#lib/components/activities/ActivityWizard.svelte';
  import DecisionHistoryCard from '#lib/components/governance/DecisionHistoryCard.svelte';
  import SegmentedChoice from '#lib/components/SegmentedChoice.svelte';
  import type { Activity } from '#lib/domain/activities.ts';
  import { dayOfActivity } from '#lib/domain/activityCalendar.ts';
  import { activityQuickPicks } from '#lib/domain/activityForm.ts';
  import { dayWindow, planOpen, scheduleDays } from '#lib/domain/eventSchedule.ts';
  import { inProgress, isSoftwareProject } from '#lib/domain/software.ts';
  import { placeSearch } from '#lib/services/locations.ts';
  import { connection } from '#lib/stores/connection.svelte.ts';

  import { page } from '$app/state';
  import { tick } from 'svelte';

  import { tellActivity } from './phaseNotice.ts';
  import { ActivitiesState, stageOptions } from './activitiesState.svelte.ts';
  import type { DetailState } from './detailState.svelte.ts';
  import ShareCard from './distribution/ShareCard.svelte';
  import CollectiveRequests from './requests/CollectiveRequests.svelte';
  import CodeAddDock from './software/CodeAddDock.svelte';
  import SoftwarePanel from './software/SoftwarePanel.svelte';
  import { openSoftwareLink } from './software/softwareLink.ts';
  import SoftwareWizard from './software/SoftwareWizard.svelte';

  import '#lib/components/styles/activities.css';

  /**
   * web's Activity phase (ProductiveLifecyclePhaseFive → ActivitySchedulingPanel): the calendar
   * with Add activity, the composer, upcoming activities as agenda rows, and Past activity
   * (check-ins and ratings). An event's (EventActivityPhase) marks its plan's days, takes
   * activities only on them and only until the plan ends, from organizers when they run it.
   */
  let { detail, current }: { detail: DetailState; current: boolean } = $props();

  const me = $derived(connection.current.status === 'connected' ? connection.current.agent : '');
  // svelte-ignore state_referenced_locally
  const state = new ActivitiesState(detail.id, () => me, tellActivity(detail));
  const project = $derived(detail.project);
  // A collective service's requests (ADR 0089): planned requests are accepted once written.
  const collectiveService = $derived(project?.charter?.mode === 'collective-service');
  const collective: { accept?: (request: string) => void } = {};

  async function submitActivity(): Promise<void> {
    const planned = state.planning;
    if ((await state.submit()) && planned) collective.accept?.(planned.request);
  }
  const schedule = $derived(
    project?.charter?.mode === 'event'
      ? (detail.plans?.plans.find(
          (p) => p.plan.kind === 'Event' && p.leader === 'Leading' && p.approved,
        )?.plan.schedule ?? null)
      : undefined,
  );
  const planDays = $derived(schedule ? scheduleDays(schedule) : []);
  // web-backend: organizer-controlled events take activities from organizers only, and an
  // event only while its leading plan hasn't ended (`_can_propose_event_activity`).
  const mayAdd = $derived(
    project?.governance === 'organizer_controlled' ? !!project.amOrganizer : !!project?.amMember,
  );
  const canCreate = $derived(
    current && mayAdd && (schedule === undefined || (!!schedule && planOpen(schedule))),
  );
  const composerDay = $derived(state.selectedDay || planDays[0] || '');
  const planWindow = $derived(schedule ? dayWindow(schedule, composerDay) : null);
  const stages = $derived(stageOptions(detail.plans, project?.charter?.mode ?? ''));
  const quickPicks = $derived(
    activityQuickPicks(
      project?.charter?.mode ?? '',
      { label: project?.charter?.location_label ?? '', place: project?.charter?.place },
      detail.plans?.plans ?? [],
    ),
  );

  // A software project's pull requests (ADR 0086), as web shows them above the calendar;
  // the page reads them (DetailState), and a rail link opens a pull request's wizard.
  const software = $derived(isSoftwareProject(project?.charter));
  const sw = $derived(detail.software);
  $effect(() => openSoftwareLink(sw, page.url.searchParams));
  // web's Past activity: ended activities and software decisions, newest first.
  const pastTimeline = $derived(
    [
      ...state.past.map((a) => ({ id: a.id, at: a.startsAt, activity: a, entry: null })),
      ...sw.history.map((e) => ({ id: `gov-${e.id}`, at: e.createdAt, activity: null, entry: e })),
    ].sort((a, b) => b.at - a.at),
  );

  // Past sessions fold up under the upcoming ones (Take part option 2, owner 2026-12-02):
  // `state.showing === 'past'` means the fold is open.
  const hasPast = $derived(pastTimeline.length > 0);
  const pastOpen = $derived(hasPast && state.showing === 'past');
  /** Opening or closing the fold never re-opens an activity opened before. */
  function togglePast(): void {
    state.showing = pastOpen ? 'upcoming' : 'past';
    state.highlighted = null;
  }
  /** Opens the fold and brings a past session's card into view. */
  function reveal(id: string): void {
    state.showing = 'past';
    void tick().then(() =>
      document
        .getElementById(`history-card-${id}`)
        ?.scrollIntoView({ block: 'center', behavior: 'smooth' }),
    );
  }
  /** A tapped day that had sessions shows them, past ones included. */
  function pickDay(iso: string): void {
    state.selectedDay = iso;
    const hit = state.past.find((a) => dayOfActivity(a) === iso);
    if (hit) reveal(hit.id);
  }

  // A software project's Take part splits into Activities and Code, each with a count.
  const openPrs = $derived(sw.governance?.pullRequests.filter(inProgress).length ?? 0);
  const panes = $derived([
    { value: 'activities' as const, label: t('Activities'), count: state.live.length },
    { value: 'code' as const, label: t('Code'), count: openPrs },
  ]);
  // A link to a pull request (or the wizard) opens the Code tab.
  $effect(() => {
    if (sw.activeId) state.pane = 'code';
  });

  $effect(() => {
    state.highlighted = page.url.searchParams.get('activity');
    void state.load();
  });

  /** Switching tabs never re-opens an activity opened before (owner, 2026-12-02). */
  function pickPane(pane: 'activities' | 'code'): void {
    state.pane = pane;
    state.highlighted = null;
  }

  function focus(id: string): void {
    if (state.past.some((a) => a.id === id)) return reveal(id);
    state.highlighted = id;
    document.getElementById(`activity-card-${id}`)?.scrollIntoView({ block: 'center' });
  }
</script>

<section id="participation-activities" class="phase-surface activity-ui take-part-views">
  {#if software}
    <SegmentedChoice
      value={state.pane}
      ariaLabel={t('Take part')}
      options={panes}
      onChange={pickPane}
    />
    {#if sw.governance}<SoftwareWizard {sw} />{/if}
  {/if}
  {#if software && state.pane === 'code'}
    <CodeAddDock
      {canCreate}
      canPropose={!!sw.governance?.canPropose}
      onActivity={() => (pickPane('activities'), state.openComposer(composerDay, planWindow))}
      onPullRequest={() => sw.open('create-pr')}
    />
    {#if sw.governance}
      <SoftwarePanel {sw} />
    {:else}
      <div class="software-governance-placeholder">
        <h3>{t('Software governance')}</h3>
        <p>
          {t(
            'Pull request tools appear here once a leading software plan is approved for this project.',
          )}
        </p>
      </div>
    {/if}
  {:else}
    <section class="scheduling-panel">
      <ActivityCalendar
        week
        activities={state.activities}
        selectedDay={state.selectedDay}
        selectedActivity={state.highlighted ?? ''}
        {planDays}
        {canCreate}
        createActive={state.composing}
        onDay={pickDay}
        onActivity={focus}
        onCreate={() =>
          state.composing ? (state.composing = false) : state.openComposer(composerDay, planWindow)}
        adds={software && sw.governance?.canPropose
          ? [
              {
                id: 'pull-request',
                glyph: '⑂',
                label: t('Pull request'),
                detail: t('Propose a change to the code for members to vote on.'),
                onSelect: () => sw.open('create-pr'),
              },
            ]
          : undefined}
      />
      <ShareCard project={detail.id} />
      <section class="card-rail-section live-section">
        {#if state.error && !state.composing}
          <p class="validation-copy" role="alert">{state.error}</p>
        {/if}
        {#if !state.loaded}
          <SkeletonRows count={2} />
        {:else if state.live.length === 0}
          <div class="empty-card">
            {planDays.length > 0
              ? t('No activity scheduled yet. Click a marked plan day to add the first activity.')
              : t('No activities scheduled yet.')}
          </div>
        {:else}
          <ActivityAgenda
            activities={state.live}
            names={state.names}
            {me}
            planStageOf={(id) => stages.find((s) => s.id === id)?.label ?? null}
            highlighted={state.highlighted}
            readOnly={!me}
            canSuggest={!!project?.amMember}
            onCommit={state.commit}
            onSuggest={state.suggest}
            onDecline={state.decline}
            searchPeople={state.searchPeople}
          />
        {/if}
      </section>
      {#if hasPast}
        <button class="past-fold" type="button" aria-expanded={pastOpen} onclick={togglePast}>
          <span>{t('Past sessions')}<small>{pastTimeline.length}</small></span>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" /></svg>
        </button>
      {/if}
      {#if pastOpen}
        <section class="history-section past-tab" aria-label={t('Past sessions')}>
          {#if sw.history.length === 0}
            {@render past(state.past)}
          {:else}
            <!-- web's unified history: a software project's decisions among its activities. -->
            <div class="unified-history">
              {#each pastTimeline as row (row.id)}
                {#if row.activity}
                  {@render past([row.activity])}
                {:else if row.entry && project?.charter}
                  <DecisionHistoryCard
                    entry={row.entry}
                    names={{ ...detail.names, ...sw.names }}
                    charter={project.charter}
                    stageOf={() => project?.stage ?? ''}
                    phaseLabel={detail.phaseLabel}
                    onVote={(p, c) => detail.vote(p, c)}
                  />
                {/if}
              {/each}
            </div>
          {/if}
        </section>
      {/if}
    </section>
  {/if}
  {#if collectiveService}
    <CollectiveRequests
      register={(accept) => (collective.accept = accept)}
      {detail}
      activities={state}
      {me}
      canPlan={canCreate}
    />
  {/if}
  {#if canCreate}
    <ActivityWizard
      open={state.composing}
      bind:form={state.form}
      planStages={stages}
      schedule={schedule ?? null}
      session={project?.charter?.mode === 'event'}
      busy={state.busy}
      error={state.error}
      onSubmit={() => void submitActivity()}
      onCancel={() => (state.composing = false)}
      searchPeople={state.searchPeople}
      places={placeSearch}
      {quickPicks}
    />
  {/if}
</section>

{#snippet past(items: Activity[])}
  <ActivityHistory
    {items}
    names={state.names}
    {me}
    planStageOf={(id) => stages.find((s) => s.id === id)?.label ?? null}
    onCheckIn={state.checkIn}
    onRate={state.rate}
  />
{/snippet}
