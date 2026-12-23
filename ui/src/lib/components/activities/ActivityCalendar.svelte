<script lang="ts">
  import { locale, plural, t } from '#lib/i18n/index.ts';

  import AddMenu from '#lib/components/governance/AddMenu.svelte';
  import type { PhaseMenuItem } from '#lib/components/governance/PhaseMenu.svelte';
  import PhaseWorkToolbar from '#lib/components/governance/PhaseWorkToolbar.svelte';
  import type { Activity } from '#lib/domain/activities.ts';
  import {
    defaultDay,
    defaultMonth,
    isoOf,
    monthDays,
    monthStart,
    weekOf,
    type ToneOf,
  } from '#lib/domain/activityCalendar.ts';
  import { zoneOf } from '#lib/domain/activityTime.ts';
  import { wall } from '#lib/domain/zone.ts';

  import '#lib/components/styles/activities.css';

  /** web's ProjectActivityCalendarCard: a month of days with activity bars (an event's plan days
   * marked), and Add activity. */
  interface Props {
    activities: Activity[];
    selectedDay: string;
    selectedActivity: string;
    /** An event's plan days (web's `plannedDayIsos`): marked, and the only days to pick. */
    planDays?: string[];
    canCreate: boolean;
    createActive: boolean;
    onDay: (iso: string) => void;
    onActivity: (id: string) => void;
    onCreate: () => void;
    /** A personal service's slots are green while open (web's slot `statusTone`). */
    toneOf?: ToneOf;
    /** The UX pass's week strip (ADR 0102): one week shown, the month behind its name. */
    week?: boolean;
    /** Other things to add beside an activity (a software project's Pull request): with
     * them the dock shows one "+ Add ▾" (owner-approved mockup, 2026-11-26). */
    adds?: PhaseMenuItem[] | undefined;
  }

  let p: Props = $props();

  // svelte-ignore state_referenced_locally
  let month = $state(defaultMonth(p.activities, Date.now(), p.selectedDay || p.planDays?.[0]));
  // svelte-ignore state_referenced_locally
  let cursor = $state(defaultDay(p.activities, Date.now(), p.selectedDay || p.planDays?.[0]));
  let wholeMonth = $state(false);
  const strip = $derived(!!p.week && !wholeMonth);
  let hoveredDay = $state('');
  // The plans load after the calendar: the first plan day, once known, picks the month.
  let seeded = false;
  $effect(() => {
    const first = p.planDays?.[0];
    if (!first || seeded) return;
    seeded = true;
    if (!p.selectedDay) {
      month = defaultMonth(p.activities, Date.now(), first);
      cursor = defaultDay(p.activities, Date.now(), first);
    }
  });
  let hoveredActivity = $state('');

  const monthGrid = $derived(monthDays(month, p.activities, Date.now(), p.toneOf));
  const days = $derived(strip ? weekOf(monthGrid, isoOf(cursor)) : monthGrid);
  const WEEKDAYS = [t('Mon'), t('Tue'), t('Wed'), t('Thu'), t('Fri'), t('Sat'), t('Sun')];
  // One letter a day where there's no room: its own word in each language, as the first letter
  // of the short one is the same all week in Arabic and Chinese. 2024 began on a Monday.
  const NARROW = WEEKDAYS.map((_, i) =>
    new Date(2024, 0, i + 1).toLocaleDateString(locale(), { weekday: 'narrow' }),
  );
  const label = $derived(month.toLocaleDateString(locale(), { month: 'long', year: 'numeric' }));
  const zone = zoneOf(new Date());
  const today = isoOf(wall(Date.now()));
  const agendaDay = $derived(
    p.selectedDay ||
      (days.some((d) => d.iso === today) ? today : '') ||
      days.find((d) => d.bars.length > 0)?.iso ||
      '',
  );

  function shift(offset: number): void {
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- a throwaway copy
    const next = new Date(strip ? cursor : month);
    if (strip) next.setDate(next.getDate() + offset * 7);
    else next.setMonth(next.getMonth() + offset);
    month = monthStart(next);
    cursor = strip ? next : month;
  }

  /** The month's name opens the whole month, and folds it back onto the picked day's week. */
  function toggleMonth(): void {
    wholeMonth = !wholeMonth;
    if (!wholeMonth && agendaDay) {
      cursor = new Date(`${agendaDay}T12:00`);
      month = monthStart(cursor);
    }
  }

  const past = (iso: string): boolean => iso < today;
  const planned = $derived(new Set(p.planDays ?? []));
  // web's isViewableDay: with plan days, only they can be picked.
  const pickable = (iso: string): boolean => planned.size === 0 || planned.has(iso);
  const pick = (iso: string): void => {
    if (pickable(iso)) p.onDay(iso);
  };
</script>

<div
  class="calendar-shell surface-card"
  class:week-strip={strip}
  class:week-month={p.week && !strip}
>
  <div class="calendar-toolbar">
    <button
      aria-label={strip ? t('Previous week') : t('Previous month')}
      title={strip ? t('Previous week') : t('Previous month')}
      class="month-button"
      type="button"
      onclick={() => shift(-1)}
    >
      <svg class="flip" aria-hidden="true" viewBox="0 0 24 24" width="16" height="16">
        <path
          d="M14.5 6.5 9 12l5.5 5.5"
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
        />
      </svg>
    </button>
    {#snippet monthName()}
      {t(label)}{#if zone}
        <span class="zone-label" title={t('Times are shown in your Display timezone')}
          >· {zone}</span
        >{/if}
    {/snippet}
    {#if p.week}
      <button
        class="month-label month-toggle"
        type="button"
        aria-expanded={wholeMonth}
        title={wholeMonth ? t('Show one week') : t('Show the whole month')}
        onclick={toggleMonth}
      >
        {@render monthName()}
        <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16">
          <path
            d="M6 9l6 6 6-6"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2.2"
          />
        </svg>
      </button>
    {:else}
      <strong class="month-label">{@render monthName()}</strong>
    {/if}
    <button
      aria-label={strip ? t('Next week') : t('Next month')}
      title={strip ? t('Next week') : t('Next month')}
      class="month-button"
      type="button"
      onclick={() => shift(1)}
    >
      <svg class="flip" aria-hidden="true" viewBox="0 0 24 24" width="16" height="16">
        <path
          d="m9.5 6.5 5.5 5.5-5.5 5.5"
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
        />
      </svg>
    </button>
  </div>

  <div class="calendar-grid calendar-header-row">
    {#each WEEKDAYS as weekday, i (weekday)}
      <span>
        <span class="weekday-full">{weekday}</span>
        <span class="weekday-short">{NARROW[i]}</span>
      </span>
    {/each}
  </div>
  <div class="calendar-grid">
    {#each days as day, index (day.iso)}
      <div
        class="calendar-cell"
        class:muted-day={!day.inMonth}
        class:past-day={past(day.iso)}
        class:planned-day={planned.has(day.iso)}
        class:unplanned-day={planned.size > 0 && !planned.has(day.iso)}
        class:hovered-day={hoveredDay === day.iso}
        class:selected-day={agendaDay === day.iso}
        class:today-day={today === day.iso}
        role="button"
        tabindex={pickable(day.iso) ? 0 : -1}
        aria-disabled={!pickable(day.iso)}
        aria-label={`${day.day}${day.bars.length ? `, ${plural(day.bars.length, '{n} activity', '{n} activities')}` : ''}`}
        onmouseenter={() => (hoveredDay = day.iso)}
        onmouseleave={() => (hoveredDay = '')}
        onfocus={() => (hoveredDay = day.iso)}
        onblur={() => (hoveredDay = '')}
        ontouchstart={() => (hoveredDay = day.iso)}
        onclick={() => pick(day.iso)}
        onkeydown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            pick(day.iso);
          }
        }}
      >
        {#if strip}
          <span class="cell-weekday" aria-hidden="true">{NARROW[index % 7]}</span>
        {/if}
        <span class="calendar-day-number">{day.day}</span>
        {#if planned.has(day.iso) && day.bars.length === 0}
          <span class="planned-indicator" aria-hidden="true"></span>
        {/if}
        <div class="activity-dots" aria-hidden="true">
          {#each day.bars.slice(0, 3) as bar (bar.id)}
            <span class={`activity-dot tone-${bar.tone}`}></span>
          {/each}
        </div>
        <div class="timeline-track">
          {#each day.bars as bar (bar.id)}
            <button
              class={`timeline-item tone-${bar.tone}`}
              class:hovered-activity={hoveredActivity === bar.id}
              class:selected-activity={p.selectedActivity === bar.id}
              style={`top:${bar.top}%;height:${bar.height}%;inset-inline-start:${bar.left}%;width:${bar.width}%;`}
              type="button"
              aria-label={`${bar.title}, ${bar.label}`}
              title={`${bar.title}, ${bar.label}`}
              onmouseenter={() => (hoveredActivity = bar.id)}
              onmouseleave={() => (hoveredActivity = '')}
              onfocus={() => (hoveredActivity = bar.id)}
              onblur={() => (hoveredActivity = '')}
              onclick={(e) => {
                e.stopPropagation();
                p.onActivity(bar.id);
              }}
            ></button>
          {/each}
        </div>
      </div>
    {/each}
  </div>
</div>

{#if p.canCreate || p.adds?.length}
  <PhaseWorkToolbar>
    <AddMenu
      items={[
        ...(p.canCreate
          ? [
              {
                id: 'activity',
                glyph: '+',
                label: t('Activity'),
                detail: t('A session, shift or task people can sign up for.'),
                onSelect: p.onCreate,
              },
            ]
          : []),
        ...(p.adds ?? []),
      ]}
      single={t('Add activity')}
      active={p.createActive}
    />
  </PhaseWorkToolbar>
{/if}
