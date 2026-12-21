<script lang="ts">
  import { locale, t } from '#lib/i18n/index.ts';
  import { timing, type CalItem } from '#lib/domain/myCalendar.ts';
  import { wall } from '#lib/domain/zone.ts';

  /** One thing on a calendar day: its time, what and where; the tapped one outlined with its
   * actions (open its page, add it to the phone's calendar). */
  interface Props {
    item: CalItem;
    tapped: boolean;
    onOpen: (item: CalItem) => void;
    onPhone: (item: CalItem) => void;
  }

  let { item, tapped, onOpen, onPhone }: Props = $props();

  const now = Date.now();
  const clock = (at: number): string =>
    wall(at).toLocaleTimeString(locale(), {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: 'UTC',
    });
</script>

<article
  class="cal-item cal-{item.kind}"
  class:tapped
  class:cal-done={timing(item, now) === 'finished'}
>
  <button type="button" class="cal-item-main" onclick={() => onOpen(item)}>
    <span class="cal-time">
      {#if item.allDay}{t('All day')}{:else}<strong>{clock(item.startsAt)}</strong
        >{#if item.endsAt}<small>{t('to {time}', { time: clock(item.endsAt) })}</small>{/if}{/if}
    </span>
    <span class="cal-bar" aria-hidden="true"></span>
    <span class="cal-copy">
      <small class="cal-kicker">{tapped ? `${t('Tapped')} · ${item.kicker}` : item.kicker}</small>
      <strong
        >{item.title}{#if timing(item, now)}<em class="cal-tag cal-tag-{timing(item, now)}"
            >{timing(item, now) === 'live' ? t('In progress') : t('Finished')}</em
          >{/if}</strong
      >
      {#if item.line}<small>{item.line}</small>{/if}
    </span>
  </button>
  {#if tapped}
    <div class="cal-actions">
      <button type="button" class="cal-open" onclick={() => onOpen(item)}>{t('Open')}</button>
      <button type="button" class="cal-phone" onclick={() => onPhone(item)}
        >{t('Add to phone calendar')}</button
      >
    </div>
  {/if}
</article>
