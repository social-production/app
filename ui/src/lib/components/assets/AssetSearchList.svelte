<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { assetState, type AssetItem } from '#lib/domain/assets.ts';

  /**
   * Search every asset on the network (approved mockup "Request", "Search the whole commons"): the
   * best matches with the group that keeps each. Choosing one opens that group with it ticked.
   */
  interface Row extends AssetItem {
    manager: string;
    managerTitle: string;
  }
  interface Props {
    rows: Row[] | null;
    onPick: (row: Row) => void;
  }

  let { rows, onPick }: Props = $props();

  let query = $state('');
  const found = $derived.by(() => {
    const q = query.trim().toLowerCase();
    const held = (rows ?? []).filter((a) => a.status === 'held');
    return (q ? held.filter((a) => a.name.toLowerCase().includes(q)) : held).slice(0, 8);
  });
</script>

<label class="as-field">
  <span>{t('What do you need?')}</span>
  <input type="search" placeholder={t('A ladder, a trailer, a hall…')} bind:value={query} />
</label>
{#if rows === null}
  <p class="as-sheet-small">{t('Looking through the network’s commons…')}</p>
{:else if found.length === 0}
  <p class="as-sheet-note">{t('Nothing on the network matches yet.')}</p>
{:else}
  <ul class="as-pick">
    {#each found as a (a.id)}
      {@const s = assetState(a)}
      <li>
        <button type="button" class="as-pick-row" onclick={() => onPick(a)}>
          <span class="as-pick-name">{a.name}<small>{a.managerTitle}</small></span>
          <span class={`as-st as-${s.tone}`}><i aria-hidden="true"></i>{t(s.label)}</span>
        </button>
      </li>
    {/each}
  </ul>
{/if}
