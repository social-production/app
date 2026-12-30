<script lang="ts">
  import Loading from '#lib/components/loading/Loading.svelte';
  import { t } from '#lib/i18n/index.ts';
  import ActivityAgenda from '#lib/components/activities/ActivityAgenda.svelte';
  import ActivityCalendar from '#lib/components/activities/ActivityCalendar.svelte';
  import ActivityWizard from '#lib/components/activities/ActivityWizard.svelte';
  import SegmentedChoice from '#lib/components/SegmentedChoice.svelte';
  import { dayOfActivity } from '#lib/domain/activityCalendar.ts';
  import { activityQuickPicks } from '#lib/domain/activityForm.ts';
  import { dayWindow, planOpen, scheduleDays } from '#lib/domain/eventSchedule.ts';
  import { inProgress, isSoftwareProject } from '#lib/domain/software.ts';
  import { placeSearch } from '#lib/services/locations.ts';
  import { personHere } from '#lib/stores/connection.svelte.ts';
  import { onPull } from '#lib/stores/returns.ts';

  import { page } from '$app/state';
  import { tick } from 'svelte';

  import { tellActivity } from '../detail/phaseNotice.ts';
  import { ActivitiesState, stageOptions } from './activitiesState.svelte.ts';
  import type { DetailState } from '../detail/detailState.svelte.ts';
  import StockCard from '../distribution/StockCard.svelte';
  import ProducedAddDock from '../distribution/ProducedAddDock.svelte';
  import { producedRequest } from '../distribution/openProduced.svelte.ts';
  import JoinFirst from './JoinFirst.svelte';
  import PastSessions from './PastSessions.svelte';
  import { takePartAdds } from './takePartAdds.ts';
  import CollectiveRequests from '../requests/CollectiveRequests.svelte';
  import { requestsDock } from '../requests/requestsDock.svelte.ts';
  import CodeAddDock from '../software/CodeAddDock.svelte';
  import SoftwarePanel from '../software/SoftwarePanel.svelte';
  import { openSoftwareLink } from '../software/softwareLink.ts';
  import SoftwareWizard from '../software/SoftwareWizard.svelte';

  import '#lib/components/styles/activities.css';

  /** web's Activity phase: calendar, composer, agenda, stock and Past activity. An event's marks
   * its plan's days and takes activities only on them, until the plan ends. */
  let { detail, current }: { detail: DetailState; current: boolean } = $props();

  const me = $derived(personHere());
  // svelte-ignore state_referenced_locally
  const state = new ActivitiesState(detail.id, () => me, tellActivity(detail));
  $effect(() => onPull(() => state.load()));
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

  // A software project's Take part splits into Activities and Code, a collective service's into
  // Activities and Requests (approved mockup, 2026-12-09), and a project whose distribution plan
  // allows any method gains Produced (walkthrough, owner 9 Dec). Each counts.
  const openPrs = $derived(sw.governance?.pullRequests.filter(inProgress).length ?? 0);
  const produce = $derived(!software && state.produced !== null);
  const panes = $derived(
    [
      { value: 'activities' as const, label: t('Activities'), count: state.live.length },
      software ? { value: 'code' as const, label: t('Code'), count: openPrs } : null,
      collectiveService
        ? { value: 'requests' as const, label: t('Requests'), count: requestsDock.count }
        : null,
      produce
        ? { value: 'produced' as const, label: t('Produced'), count: state.producedCount }
        : null,
    ].filter((pane) => pane !== null),
  );
  // A link to a pull request (or the wizard) opens the Code tab.
  $effect(() => {
    if (sw.activeId) state.pane = 'code';
  });

  $effect(() => {
    state.highlighted = page.url.searchParams.get('activity');
    void state.load();
  });

  /** Switching tabs never re-opens an activity opened before (owner, 2026-12-02). */
  // The Details tab's produce row and the pick-up lines open the Produced tab.
  $effect(() => {
    if (producedRequest.open && produce) {
      producedRequest.open = false;
      pickPane('produced');
    }
  });

  function pickPane(pane: 'activities' | 'code' | 'produced' | 'requests'): void {
    state.pane = pane;
    state.highlighted = null;
  }

  function focus(id: string): void {
    if (state.past.some((a) => a.id === id)) return reveal(id);
    state.highlighted = id;
    document.getElementById(`activity-card-${id}`)?.scrollIntoView({ block: 'center' });
  }

  // A non-member who taps Join on a role is asked to join the project first (JoinFirst).
  function commit(activity: string, role: number | null, ticked = false): Promise<void> {
    if (role === null || !me || !project || project.amMember)
      return state.commit(activity, role, ticked);
    state.joinFirst = { activity, role, ticked };
    return Promise.resolve();
  }
</script>

<section id="participation-activities" class="phase-surface activity-ui take-part-views">
  {#if software || produce || collectiveService}
    <SegmentedChoice
      value={state.pane}
      ariaLabel={t('Take part')}
      options={panes}
      onChange={pickPane}
    />
    {#if software && sw.governance}<SoftwareWizard {sw} />{/if}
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
  {:else if state.pane === 'produced' && produce}
    <ProducedAddDock
      {canCreate}
      onActivity={() => (pickPane('activities'), state.openComposer(composerDay, planWindow))}
      produced={project?.amMember ? state.produced : null}
    />
  {:else if !(collectiveService && state.pane === 'requests')}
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
        adds={takePartAdds(
          software && sw.governance?.canPropose ? () => sw.open('create-pr') : null,
          project?.amMember ? state.produced : null,
          collectiveService ? requestsDock.adds : [],
        )}
      />
      <section class="card-rail-section live-section">
        {#if state.error && !state.composing}
          <p class="validation-copy" role="alert">{state.error}</p>
        {/if}
        {#if !state.loaded}
          <Loading />
        {:else if state.live.length === 0}
          <div class="empty-card">
            {!canCreate
              ? t('No activities scheduled yet.')
              : schedule?.mode === 'weekly'
                ? t('No session yet. Tap a marked day to add the next one.')
                : planDays.length > 0
                  ? t('No activity scheduled yet. Tap a marked plan day to add the first activity.')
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
            onCommit={commit}
            onSuggest={state.suggest}
            onDecline={state.decline}
            searchPeople={state.searchPeople}
            pickupOf={(a) => state.pickups[a.id] ?? null}
            onPickup={() => pickPane('produced')}
          />
        {/if}
      </section>
      <PastSessions {state} {detail} {stages} {me} />
    </section>
  {/if}
  {#if !software}
    <!-- Always mounted so the + menu knows whether the plan allows sharing; shown on Produced. -->
    <div class="produced-pane" hidden={!(produce && state.pane === 'produced')}>
      <StockCard
        here={{
          id: detail.id,
          seed: project?.networkSeed ?? '',
          name: project?.charter?.title ?? '',
        }}
        register={(open) => (state.produced = open)}
        onDropOff={() => state.openComposer(composerDay, planWindow)}
        changes={state.activities.length}
        onCount={(n, ups) => ((state.producedCount = n), (state.pickups = ups))}
      />
    </div>
  {/if}
  {#if collectiveService}
    <CollectiveRequests
      register={(accept) => (collective.accept = accept)}
      {detail}
      activities={state}
      {me}
      canPlan={canCreate}
      shown={state.pane === 'requests'}
      onShow={() => pickPane('requests')}
      onActivity={() => (pickPane('activities'), state.openComposer(composerDay, planWindow))}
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

<JoinFirst {state} {detail} />
