<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { itemLabel, type StockItem } from '#lib/domain/stock.ts';

  import BatchPic from './BatchPic.svelte';

  import '#lib/components/styles/ux/stock.css';

  /**
   * "What was made" in the batch form (owner, 9 Dec): more of something already in stock, whose
   * list moves onto the new batch once the earlier one runs out, or something new.
   */
  interface Props {
    earlier: StockItem[];
    follows: string | null;
    onPick: (item: StockItem | null) => void;
  }

  let { earlier, follows, onPick }: Props = $props();

  const picked = $derived(earlier.find((s) => s.id === follows) ?? null);
  const waiting = $derived(picked?.view?.waiting ?? 0);
</script>

<div class="as-field">
  <span>{t('What was made')}</span>
  <div class="batch-follow" role="radiogroup" aria-label={t('What was made')}>
    {#each earlier as s (s.id)}
      <button
        class="batch-opt"
        class:on={follows === s.id}
        type="button"
        role="radio"
        aria-checked={follows === s.id}
        onclick={() => onPick(s)}
      >
        <BatchPic photo={s.batch.photo} />
        <span>
          <b>{t('More {item}', { item: itemLabel(s) })}</b>
          <small>{t('{n} on the list', { n: s.view?.waiting ?? 0 })}</small>
        </span>
      </button>
    {/each}
    <button
      class="batch-opt"
      class:on={follows === null}
      type="button"
      role="radio"
      aria-checked={follows === null}
      onclick={() => onPick(null)}
    >
      <span><b>{t('Something new')}</b><small>{t('It starts its own list.')}</small></span>
    </button>
  </div>
  {#if picked}
    <p class="as-sheet-note">
      {waiting > 0
        ? t(
            'The {n} people still waiting for {item} move onto this one’s list once it runs out, keeping their place.',
            { n: waiting, item: itemLabel(picked) },
          )
        : t('Anyone still waiting for {item} when it runs out moves onto this one’s list.', {
            item: itemLabel(picked),
          })}
    </p>
  {/if}
</div>
