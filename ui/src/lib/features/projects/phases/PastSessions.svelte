<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ActivityHistory from '#lib/components/activities/ActivityHistory.svelte';
  import DecisionHistoryCard from '#lib/components/governance/DecisionHistoryCard.svelte';
  import type { Activity } from '#lib/domain/activities.ts';

  import type { ActivitiesState, stageOptions } from './activitiesState.svelte.ts';
  import type { DetailState } from '../detail/detailState.svelte.ts';

  /** Past sessions under the upcoming ones (Take part option 2, owner 2026-12-02), with a
   * software project's decisions among them. */
  let {
    state,
    detail,
    stages,
    me,
  }: {
    state: ActivitiesState;
    detail: DetailState;
    stages: ReturnType<typeof stageOptions>;
    me: string;
  } = $props();

  const project = $derived(detail.project);
  const sw = $derived(detail.software);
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
</script>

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
