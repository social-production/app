<script lang="ts">
  import { locale, t } from '#lib/i18n/index.ts';
  import { dotsOf, type CalItem } from '#lib/domain/myCalendar.ts';

  /** Seven days with dots under the busy ones; swipe or the arrows move a week. */
  interface Props {
    week: string[];
    day: string;
    today: string;
    days: Map<string, CalItem[]>;
    onPick: (day: string) => void;
    onMove?: (weeks: number) => void;
  }

  let { week, day, today, days, onPick, onMove }: Props = $props();

  const name = (iso: string): string =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale(), {
      weekday: 'short',
      timeZone: 'UTC',
    });
  let startX = 0;
</script>

<div
  class="cal-week"
  role="group"
  aria-label={t('Week')}
  data-own-swipe
  ontouchstart={(e) => (startX = e.touches[0]?.clientX ?? 0)}
  ontouchend={(e) => {
    const dx = (e.changedTouches[0]?.clientX ?? 0) - startX;
    if (onMove && Math.abs(dx) > 60) onMove(dx < 0 ? 1 : -1);
  }}
>
  {#if onMove}
    <button
      type="button"
      class="cal-week-arrow"
      aria-label={t('Previous week')}
      onclick={() => onMove(-1)}>‹</button
    >
  {/if}
  {#each week as iso (iso)}
    <button
      type="button"
      class="cal-weekday"
      class:on={iso === day}
      class:today={iso === today}
      aria-pressed={iso === day}
      onclick={() => onPick(iso)}
    >
      <small>{name(iso)}</small>
      <strong>{Number(iso.slice(8))}</strong>
      <span class="cal-dots" aria-hidden="true">
        {#each dotsOf(days.get(iso)) as kind (kind)}<i class="cal-dot cal-{kind}"></i>{/each}
      </span>
    </button>
  {/each}
  {#if onMove}
    <button
      type="button"
      class="cal-week-arrow"
      aria-label={t('Next week')}
      onclick={() => onMove(1)}>›</button
    >
  {/if}
</div>
