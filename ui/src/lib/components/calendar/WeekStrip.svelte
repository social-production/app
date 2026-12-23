<script lang="ts">
  import { locale, t } from '#lib/i18n/index.ts';
  import { addDays, dotsOf, type CalItem } from '#lib/domain/myCalendar.ts';

  import Pager from './Pager.svelte';

  /** Seven days with dots under the busy ones; swipe or the arrows slide to another week. */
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
  let pager: Pager;
  /** The strip `by` weeks away, the same weekday chosen. */
  const beside = (by: number): { dates: string[]; chosen: string } => ({
    dates: by === 0 ? week : week.map((d) => addDays(d, 7 * by)),
    chosen: addDays(day, 7 * by),
  });
</script>

<div class="cal-week" role="group" aria-label={t('Week')} data-own-swipe>
  {#if onMove}
    <button
      type="button"
      class="cal-week-arrow"
      aria-label={t('Previous week')}
      onclick={() => void pager.move(-1)}>‹</button
    >
  {/if}
  <Pager bind:this={pager} {onMove}>
    {#snippet pane(by)}
      {@const { dates, chosen } = beside(by)}
      <div class="cal-week-days">
        {#each dates as iso (iso)}
          <button
            type="button"
            class="cal-weekday"
            class:on={iso === chosen}
            class:today={iso === today}
            aria-pressed={iso === chosen}
            onclick={() => onPick(iso)}
          >
            <small>{name(iso)}</small>
            <strong>{Number(iso.slice(8))}</strong>
            <span class="cal-dots" aria-hidden="true">
              {#each dotsOf(days.get(iso)) as kind (kind)}<i class="cal-dot cal-{kind}"></i>{/each}
            </span>
          </button>
        {/each}
      </div>
    {/snippet}
  </Pager>
  {#if onMove}
    <button
      type="button"
      class="cal-week-arrow"
      aria-label={t('Next week')}
      onclick={() => void pager.move(1)}>›</button
    >
  {/if}
</div>
