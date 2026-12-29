<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import SegmentedChoice from '#lib/components/SegmentedChoice.svelte';
  import { columnsThatFit, MAX_COLUMNS, MIN_COLUMN } from '#lib/domain/feedColumns.ts';
  import { feedLook, setFeedLook } from '#lib/stores/feedLook.svelte.ts';

  /**
   * On a computer, beside a feed's filter button: how many columns, how wide, and plain rows or
   * cards (owner's drawing 9-feed-choice, 29 Dec 2026; ADR 0203). The feed changes behind it.
   */
  const id = $props.id();
  let button = $state<HTMLButtonElement>();
  let panel = $state<HTMLElement>();
  let open = $state(false);
  const now = $derived(feedLook.shown);
  const fits = $derived(columnsThatFit(feedLook.room));
  const counts = $derived(
    Array.from({ length: MAX_COLUMNS }, (_, i) => ({
      value: String(i + 1),
      label: String(i + 1),
      disabled: i + 1 > fits,
    })),
  );
  const styles = [
    { value: 'feed', label: t('Feed') },
    { value: 'cards', label: t('Cards') },
  ];
  const filled = $derived(
    now && now.widest > MIN_COLUMN
      ? ((now.width - MIN_COLUMN) / (now.widest - MIN_COLUMN)) * 100
      : 100,
  );

  /** Under the button, once: the slider must not move away while it is dragged. */
  function place(): void {
    if (!button || !panel) return;
    const at = button.getBoundingClientRect();
    const rtl = getComputedStyle(button).direction === 'rtl';
    const start = rtl ? at.left : at.right - WIDTH;
    panel.style.top = `${at.bottom + 6}px`;
    panel.style.left = `${Math.min(innerWidth - WIDTH - 8, Math.max(8, start))}px`;
  }
  const WIDTH = 288;
</script>

{#if now}
  <button
    type="button"
    class="feed-tune feed-look-button"
    class:open
    bind:this={button}
    popovertarget={`${id}-look`}
    aria-label={t('Feed layout')}
    aria-haspopup="dialog"
    aria-expanded={open}
    title={t('Feed layout')}
  >
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3.5" y="4.5" width="7" height="15" rx="1.8" />
      <rect x="13.5" y="4.5" width="7" height="15" rx="1.8" />
    </svg>
  </button>
  <div
    id={`${id}-look`}
    class="feed-look"
    bind:this={panel}
    popover="auto"
    role="dialog"
    aria-label={t('Feed layout')}
    onbeforetoggle={(e) => e.newState === 'open' && place()}
    ontoggle={(e) => (open = e.newState === 'open')}
  >
    <h3>{t('Columns')}</h3>
    <SegmentedChoice
      value={String(now.columns)}
      ariaLabel={t('Columns')}
      options={counts}
      onChange={(v) => setFeedLook({ columns: Number(v) })}
    />
    <h3>{t('Width')}</h3>
    <div class="feed-look-width">
      <span aria-hidden="true">{t('Narrow')}</span>
      <input
        type="range"
        aria-label={t('Width')}
        min={MIN_COLUMN}
        max={now.widest}
        step="10"
        value={now.width}
        style:--filled={`${filled}%`}
        oninput={(e) => setFeedLook({ width: Number(e.currentTarget.value) })}
      />
      <span aria-hidden="true">{t('Wide')}</span>
    </div>
    <h3>{t('Style [look]')}</h3>
    <SegmentedChoice
      value={now.cards ? 'cards' : 'feed'}
      ariaLabel={t('Style [look]')}
      options={styles}
      onChange={(v) => setFeedLook({ cards: v === 'cards' })}
    />
  </div>
{/if}
