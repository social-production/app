<script lang="ts">
  import { locale, t } from '#lib/i18n/index.ts';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import WeekStrip from '#lib/components/calendar/WeekStrip.svelte';
  import { byDay, dayOf, weekOf } from '#lib/domain/myCalendar.ts';
  import { wall } from '#lib/domain/zone.ts';
  import { activityRail } from '#lib/stores/activityRail.svelte.ts';
  import '#lib/components/styles/ux/calendar.css';

  /** The rail's "This week" card (ADR 0155): the week's days with dots, and your next two
   * things; a day or the calendar button opens My calendar there. */
  let { onClose }: { onClose: () => void } = $props();

  const today = $derived(dayOf(Date.now()));
  const days = $derived(byDay(activityRail.calendar));
  const next = $derived(
    activityRail.calendar
      .filter((i) => i.kind !== 'project' && (i.endsAt ?? i.startsAt) > Date.now())
      .sort((a, b) => a.startsAt - b.startsAt)
      .slice(0, 2),
  );
  const dayLine = (at: number): string =>
    dayOf(at) === today
      ? t('Today')
      : wall(at).toLocaleDateString(locale(), { weekday: 'short', timeZone: 'UTC' });
  const timeLine = (at: number): string =>
    wall(at).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });

  function open(day: string): void {
    onClose();
    void goto(`${resolve('/calendar')}?day=${day}`);
  }
</script>

<div class="rail-week-card">
  <div class="rail-week-head">
    <span>{t('This week')}</span>
    <a
      class="rail-calendar-button"
      href={resolve('/calendar')}
      aria-label={t('Open calendar')}
      title={t('Open calendar')}
      onclick={(e) => {
        e.preventDefault();
        open(today);
      }}><ToolbarIcon name="calendar" /></a
    >
  </div>
  <WeekStrip week={weekOf(today)} day={today} {today} {days} onPick={open} />
  {#each next as item (item.id)}
    <button
      type="button"
      class={`rail-week-next cal-${item.kind}`}
      onclick={() => open(dayOf(item.startsAt))}
    >
      <span class="rail-week-when"
        ><small>{dayLine(item.startsAt)}</small><strong>{timeLine(item.startsAt)}</strong></span
      >
      <span class="cal-bar" aria-hidden="true"></span>
      <span class="cal-copy"
        ><strong>{item.title}</strong><small>{item.line || item.kicker}</small></span
      >
    </button>
  {/each}
</div>
