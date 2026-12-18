<script lang="ts">
  import { locale, t } from '#lib/i18n/index.ts';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { untrack } from 'svelte';
  import SettingSwitch from '#lib/components/settings/SettingSwitch.svelte';
  import { spaceHref } from '#lib/components/cards/spaceHref.ts';
  import { icsOf, type CalItem } from '#lib/domain/myCalendar.ts';
  import type { CharterMode } from '#lib/domain/projects.ts';
  import { projectPageOf } from '#lib/services/notifications.ts';
  import { myAgent } from '#lib/services/people.ts';
  import { activityRail } from '#lib/stores/activityRail.svelte.ts';

  import CalendarItem from '#lib/components/calendar/CalendarItem.svelte';
  import { CalendarState } from './calendarState.svelte.ts';
  import { tappedFrom } from './tapped.ts';
  import MonthGrid from '#lib/components/calendar/MonthGrid.svelte';
  import WeekStrip from '#lib/components/calendar/WeekStrip.svelte';
  import '#lib/components/styles/ux/settingrows.css';
  import '#lib/components/styles/ux/calendar.css';

  /** My calendar (ADR 0155): a week strip and the days' plans, or the month; opened from the
   * right rail, or from a card's or page's date with that thing outlined. */
  let me = $state<string | null>(null);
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

  const heading = (iso: string): string =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale(), {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      timeZone: 'UTC',
    });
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
  <header class="page-header cal-header">
    <button type="button" class="cal-back" aria-label={t('Back')} onclick={() => history.back()}
      >‹</button
    >
    <h1>{t('My calendar')}</h1>
    <button
      type="button"
      class="cal-view"
      onclick={() => (cal.view = cal.view === 'week' ? 'month' : 'week')}
      >{cal.view === 'week' ? t('Month') : t('Week')}</button
    >
  </header>

  {#if cal.view === 'week'}
    <div class="cal-subhead">
      <strong>{monthTitle}</strong>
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
      month={cal.month}
      day={cal.day}
      today={cal.today}
      days={cal.days}
      onPick={(d) => cal.pick(d)}
      onMove={(n) => cal.moveMonth(n)}
      onSet={(y, m) => cal.setMonth(y, m)}
    />
  {/if}

  <SettingSwitch
    label={t('Show what’s on near me')}
    checked={cal.near}
    onToggle={() => void cal.setNear(!cal.near)}
  />
  <div class="cal-legend" aria-hidden="true">
    <span><i class="cal-dot cal-going"></i>{t('I’m going')}</span>
    <span><i class="cal-dot cal-project"></i>{t('My projects')}</span>
    <span><i class="cal-dot cal-commons"></i>{t('Requests & commons')}</span>
    {#if cal.near}<span><i class="cal-dot cal-near"></i>{t('Near me')}</span>{/if}
  </div>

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
        {activityRail.loaded ? t('Nothing on this day.') : t('Loading your plans…')}
      </p>
    {/each}
  {/each}
</section>
