<script lang="ts">
  import { locale, t } from '#lib/i18n/index.ts';
  import {
    dotsOf,
    firstPick,
    monthGrid,
    shiftMonth,
    type CalItem,
  } from '#lib/domain/myCalendar.ts';

  import Pager from './Pager.svelte';

  /** The whole month (approved mockup "Month", 18 Dec): a dot for each kind of thing on a day.
   * Swipe, or the arrows on a computer, slide to another month; the page's title picks month and year. */
  interface Props {
    month: [number, number];
    day: string;
    today: string;
    days: Map<string, CalItem[]>;
    onPick: (day: string) => void;
    onMove: (months: number) => void;
  }

  let { month, day, today, days, onPick, onMove }: Props = $props();

  let pager: Pager;
  /** Slide a month on or back: the arrows beside the title. */
  export const move = (step: 1 | -1): void => void pager.move(step);

  /** The month `by` away and the day that will be chosen there. */
  const beside = (by: number): { grid: ReturnType<typeof monthGrid>; chosen: string } => {
    const [y, m] = shiftMonth(month[0], month[1], by);
    return { grid: monthGrid(y, m), chosen: by === 0 ? day : firstPick(y, m, today) };
  };
  const spoken = (iso: string): string =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale(), {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      timeZone: 'UTC',
    });
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Date(Date.UTC(2026, 10, 30 + i)).toLocaleDateString(locale(), {
      weekday: 'short',
      timeZone: 'UTC',
    }),
  );
</script>

<div class="cal-month" role="group" aria-label={t('Month')} data-own-swipe>
  <div class="cal-grid cal-grid-heads" aria-hidden="true">
    {#each weekdays as w (w)}<span class="cal-grid-head">{w}</span>{/each}
  </div>
  <Pager bind:this={pager} {onMove}>
    {#snippet pane(by)}
      {@const { grid, chosen } = beside(by)}
      <div class="cal-grid" role="grid">
        {#each grid as cell (cell.iso)}
          <button
            type="button"
            role="gridcell"
            class="cal-cell"
            class:out={!cell.inMonth}
            class:on={cell.iso === chosen}
            class:today={cell.iso === today}
            aria-label={spoken(cell.iso)}
            aria-selected={cell.iso === chosen}
            onclick={() => onPick(cell.iso)}
          >
            <strong>{Number(cell.iso.slice(8))}</strong>
            <span class="cal-dots" aria-hidden="true">
              {#each dotsOf(days.get(cell.iso)) as kind (kind)}<i class="cal-dot cal-{kind}"
                ></i>{/each}
            </span>
          </button>
        {/each}
      </div>
    {/snippet}
  </Pager>
</div>
