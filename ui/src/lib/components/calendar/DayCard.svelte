<script lang="ts">
  import { locale, t } from '#lib/i18n/index.ts';
  import { timing, type CalItem } from '#lib/domain/myCalendar.ts';
  import { wall } from '#lib/domain/zone.ts';

  /** Under the month (approved mockup): the chosen day's things as short rows, each with its
   * kind's colour; a row opens its page. */
  interface Props {
    heading: string;
    items: CalItem[];
    loading: boolean;
    onOpen: (item: CalItem) => void;
  }

  let { heading, items, loading, onOpen }: Props = $props();

  const now = Date.now();
  const clock = (at: number): string =>
    wall(at).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
</script>

<section class="cal-daycard">
  <h2>{heading}</h2>
  {#each items as item (item.id)}
    <button
      type="button"
      class="cal-dayrow cal-{item.kind}"
      class:cal-done={timing(item, now) === 'finished'}
      onclick={() => onOpen(item)}
    >
      <b>{item.allDay ? t('All day') : clock(item.startsAt)}</b>
      <i class="cal-bar" aria-hidden="true"></i>
      <span>
        <strong
          >{item.title}{#if timing(item, now)}<em class="cal-tag cal-tag-{timing(item, now)}"
              >{timing(item, now) === 'live' ? t('In progress') : t('Finished')}</em
            >{/if}</strong
        >
        <small>{item.kicker}{item.line ? ` · ${item.line}` : ''}</small>
      </span>
    </button>
  {:else}
    <p class="cal-empty">
      {loading
        ? t('Loading your plans… The first time can take a minute.')
        : t('Nothing on this day.')}
    </p>
  {/each}
</section>
