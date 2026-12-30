<script lang="ts">
  import { locale, t } from '#lib/i18n/index.ts';
  import { goto, replaceState } from '$app/navigation';
  import { page } from '$app/state';
  import { untrack } from 'svelte';
  import { spaceHref } from '#lib/components/cards/spaceHref.ts';
  import { icsOf, type CalItem } from '#lib/domain/myCalendar.ts';
  import type { CharterMode } from '#lib/domain/projects.ts';
  import { rememberedAccount } from '#lib/services/account.ts';
  import { projectPageOf } from '#lib/services/notifications.ts';
  import { myAgent } from '#lib/services/people.ts';
  import { activityRail } from '#lib/stores/activityRail.svelte.ts';

  import CalendarItem from '#lib/components/calendar/CalendarItem.svelte';
  import { pageHold } from '#lib/components/loading/pageHold.ts';
  import { CalendarState } from './calendarState.svelte.ts';
  import { tappedFrom } from './tapped.ts';
  import DayCard from '#lib/components/calendar/DayCard.svelte';
  import MonthGrid from '#lib/components/calendar/MonthGrid.svelte';
  import MonthPicker from '#lib/components/calendar/MonthPicker.svelte';
  import NearSettingsSheet from '#lib/components/calendar/NearSettingsSheet.svelte';
  import NearToggle from '#lib/components/calendar/NearToggle.svelte';
  import WeekStrip from '#lib/components/calendar/WeekStrip.svelte';
  import { readDefaultLocation } from '#lib/stores/defaultLocation.svelte.ts';
  import { onPull } from '#lib/stores/returns.ts';
  import '#lib/components/styles/ux/calendar.css';

  /** My calendar (ADR 0155, approved mockups "Calendar" and "Month"): the month first, with the
   * chosen day's plans under it, or a week strip and the next days; a card's or page's date
   * opens its week with that thing outlined. */
  let me = $state<string | null>(null);
  let picking = $state(false);
  let months = $state<MonthGrid>();
  let tuning = $state(false);
  const params = page.url.searchParams;
  const cal = new CalendarState(() => me, {
    day: params.get('day'),
    tapped: tappedFrom(params),
  });

  $effect(() => {
    untrack(() => {
      void myAgent().then(
        (a) => (me = a),
        () => null,
      );
      if (cal.near) void cal.loadNear();
    });
  });

  // The first time on a device there is nothing kept to show: the page comes with your plans in it.
  const hold = pageHold();
  $effect(() =>
    !activityRail.loaded && (activityRail.viewer || rememberedAccount()) ? hold() : undefined,
  );

  // What you're in comes from the side panel's own read (features/shell/reloadPage.ts).
  $effect(() => onPull(() => (cal.near ? cal.loadNear() : undefined)));

  // The chosen day stays in the address, so a reload or a re-created page keeps it.
  $effect(() => {
    const day = cal.day;
    untrack(() => {
      const url = new URL(page.url.href);
      if (url.searchParams.get('day') === day) return;
      url.searchParams.set('day', day);
      replaceState(url, page.state);
    });
  });

  const heading = (iso: string): string =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale(), {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      timeZone: 'UTC',
    });
  const monthName = (iso: string, month: 'long' | 'short'): string =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale(), {
      month,
      year: 'numeric',
      timeZone: 'UTC',
    });
  /** "December 2026"; the short name where the full one is too long for a phone's row. */
  const titleOf = (iso: string): string => {
    const full = monthName(iso, 'long');
    return full.length > 14 ? monthName(iso, 'short') : full;
  };
  const monthIso = $derived(`${cal.month[0]}-${String(cal.month[1]).padStart(2, '0')}-15`);
  const area = $derived(readDefaultLocation(me)?.place?.displayLabel || null);
  const dayHeading = $derived(
    cal.day === cal.today ? `${heading(cal.day)} · ${t('today')}` : heading(cal.day),
  );
  const monthTitle = $derived(
    new Date(`${cal.day}T12:00:00Z`).toLocaleDateString(locale(), {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }),
  );

  async function pathOf(item: CalItem): Promise<string | null> {
    if (item.href) return item.href;
    if (!item.seed) return null;
    const id = await projectPageOf(item.seed);
    return id
      ? `${spaceHref((item.mode ?? 'productive') as CharterMode, id)}${item.query ?? ''}`
      : null;
  }

  async function open(item: CalItem): Promise<void> {
    const path = await pathOf(item);
    if (path) await goto(path);
  }

  async function phone(item: CalItem): Promise<void> {
    const path = (await pathOf(item)) ?? '/';
    const blob = new Blob([icsOf(item, `${location.origin}${path}`)], { type: 'text/calendar' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${item.title.replace(/[^\p{L}\p{N} ]+/gu, '').trim() || 'event'}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
</script>

<section class="calendar-page">
  <header class="cal-header">
    <button type="button" class="cal-back" aria-label={t('Back')} onclick={() => history.back()}
      ><svg class="flip" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"
        ><path
          d="M19 12H5m6-6-6 6 6 6"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        /></svg
      ></button
    >
    {#if cal.view === 'month'}
      <button type="button" class="cal-title" onclick={() => (picking = true)}>
        <h1>{titleOf(monthIso)}</h1>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"
          ><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" /></svg
        >
      </button>
      <span class="cal-month-arrows">
        <button type="button" aria-label={t('Previous month')} onclick={() => months?.move(-1)}
          >‹</button
        >
        <button type="button" aria-label={t('Next month')} onclick={() => months?.move(1)}>›</button
        >
      </span>
    {:else}
      <h1>{t('My calendar')}</h1>
    {/if}
    <button
      type="button"
      class="cal-view"
      class:soft={cal.view === 'month'}
      onclick={() => (cal.view = cal.view === 'week' ? 'month' : 'week')}
      >{cal.view === 'week' ? t('Month') : t('Week')}</button
    >
  </header>

  {#if cal.view === 'week'}
    <div class="cal-subhead">
      <strong>{monthTitle}</strong>
      <NearToggle
        on={cal.near}
        onToggle={() => void cal.setNear({ on: !cal.near })}
        onSettings={() => (tuning = true)}
      />
    </div>
    <WeekStrip
      week={cal.week}
      day={cal.day}
      today={cal.today}
      days={cal.days}
      onPick={(d) => cal.pick(d)}
      onMove={(n) => cal.moveWeek(n)}
    />
  {:else}
    <MonthGrid
      bind:this={months}
      month={cal.month}
      day={cal.day}
      today={cal.today}
      days={cal.days}
      onPick={(d) => cal.pick(d)}
      onMove={(n) => cal.moveMonth(n)}
    />
  {/if}

  <div class="cal-legend" aria-hidden="true">
    <span><i class="cal-key cal-going"></i>{t('I’m going')}</span>
    <span><i class="cal-key cal-project"></i>{t('My projects')}</span>
    <span><i class="cal-key cal-commons"></i>{t('Requests & commons')}</span>
    {#if cal.near}<span><i class="cal-key cal-near"></i>{t('Near me')}</span>{/if}
  </div>

  {#if cal.view === 'month'}
    <NearToggle
      on={cal.near}
      onToggle={() => void cal.setNear({ on: !cal.near })}
      onSettings={() => (tuning = true)}
    />
    <DayCard
      heading={dayHeading}
      items={cal.days.get(cal.day) ?? []}
      loading={!activityRail.loaded}
      onOpen={(i) => void open(i)}
    />
  {:else}
    {#each cal.agenda as group (group.day)}
      <h2 class="cal-day">{heading(group.day)}</h2>
      {#each group.items as item (item.id)}
        <CalendarItem
          {item}
          tapped={cal.tapped?.id === item.id}
          onOpen={(i) => void open(i)}
          onPhone={(i) => void phone(i)}
        />
      {:else}
        <p class="cal-empty">
          {activityRail.loaded
            ? t('Nothing on this day.')
            : t('Loading your plans… The first time can take a minute.')}
        </p>
      {/each}
    {/each}
  {/if}
</section>

<MonthPicker
  open={picking}
  month={cal.month}
  today={cal.today}
  onSet={(y, m) => cal.setMonth(y, m)}
  onClose={() => (picking = false)}
/>
<NearSettingsSheet
  open={tuning}
  settings={cal.settings}
  {area}
  onChange={(c) => void cal.setNear(c)}
  onClose={() => (tuning = false)}
/>
