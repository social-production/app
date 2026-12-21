<script lang="ts">
  import { swipeStart, swipeStep, type SwipeStart } from '#lib/domain/swipe.ts';
  import { locale, t } from '#lib/i18n/index.ts';
  import { dotsOf, monthGrid, type CalItem } from '#lib/domain/myCalendar.ts';

  /** The whole month (approved mockup "Month", 18 Dec): a dot for each kind of thing on a day.
   * Swipe, or the arrows on a computer, move a month; the page's title picks month and year. */
  interface Props {
    month: [number, number];
    day: string;
    today: string;
    days: Map<string, CalItem[]>;
    onPick: (day: string) => void;
    onMove: (months: number) => void;
  }

  let { month, day, today, days, onPick, onMove }: Props = $props();

  const grid = $derived(monthGrid(month[0], month[1]));
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Date(Date.UTC(2026, 10, 30 + i)).toLocaleDateString(locale(), {
      weekday: 'short',
      timeZone: 'UTC',
    }),
  );
  let start: SwipeStart | null = null;
</script>

<div
  class="cal-month"
  role="group"
  aria-label={t('Month')}
  data-own-swipe
  ontouchstart={(e) => (start = swipeStart(e))}
  ontouchend={(e) => {
    const step = swipeStep(start, e);
    start = null;
    if (step) onMove(step);
  }}
>
  <div class="cal-grid" role="grid">
    {#each weekdays as w (w)}<span class="cal-grid-head" role="columnheader">{w}</span>{/each}
    {#each grid as cell (cell.iso)}
      <button
        type="button"
        role="gridcell"
        class="cal-cell"
        class:out={!cell.inMonth}
        class:on={cell.iso === day}
        class:today={cell.iso === today}
        aria-selected={cell.iso === day}
        onclick={() => onPick(cell.iso)}
      >
        <strong>{Number(cell.iso.slice(8))}</strong>
        <span class="cal-dots" aria-hidden="true">
          {#each dotsOf(days.get(cell.iso)) as kind (kind)}<i class="cal-dot cal-{kind}"></i>{/each}
        </span>
      </button>
    {/each}
  </div>
</div>
