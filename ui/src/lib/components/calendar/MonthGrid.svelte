<script lang="ts">
  import { locale, t } from '#lib/i18n/index.ts';
  import { dotsOf, monthGrid, type CalItem } from '#lib/domain/myCalendar.ts';

  /** The whole month, any month of any year: arrows, or pick the month and the year. */
  interface Props {
    month: [number, number];
    day: string;
    today: string;
    days: Map<string, CalItem[]>;
    onPick: (day: string) => void;
    onMove: (months: number) => void;
    onSet: (year: number, month: number) => void;
  }

  let { month, day, today, days, onPick, onMove, onSet }: Props = $props();

  const grid = $derived(monthGrid(month[0], month[1]));
  const monthName = (m: number): string =>
    new Date(Date.UTC(2026, m - 1, 15)).toLocaleDateString(locale(), {
      month: 'long',
      timeZone: 'UTC',
    });
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Date(Date.UTC(2026, 10, 30 + i)).toLocaleDateString(locale(), {
      weekday: 'short',
      timeZone: 'UTC',
    }),
  );
  const thisYear = $derived(Number(today.slice(0, 4)));
  const years = $derived(
    Array.from(new Set([...Array.from({ length: 11 }, (_, i) => thisYear - 5 + i), month[0]])).sort(
      (a, b) => a - b,
    ),
  );
</script>

<div class="cal-month" data-own-swipe>
  <div class="cal-month-head">
    <button
      type="button"
      class="cal-week-arrow"
      aria-label={t('Previous month')}
      onclick={() => onMove(-1)}>‹</button
    >
    <select
      aria-label={t('Month')}
      value={month[1]}
      onchange={(e) => onSet(month[0], Number(e.currentTarget.value))}
    >
      {#each Array.from({ length: 12 }, (_, i) => i + 1) as m (m)}
        <option value={m}>{monthName(m)}</option>
      {/each}
    </select>
    <select
      aria-label={t('Year')}
      value={month[0]}
      onchange={(e) => onSet(Number(e.currentTarget.value), month[1])}
    >
      {#each years as y (y)}<option value={y}>{y}</option>{/each}
    </select>
    <button
      type="button"
      class="cal-week-arrow"
      aria-label={t('Next month')}
      onclick={() => onMove(1)}>›</button
    >
  </div>
  <div class="cal-grid" role="grid" aria-label={t('Month')}>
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
