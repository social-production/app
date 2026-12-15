<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { assetState, type AssetItem } from '#lib/domain/assets.ts';

  /** Choose assets and how many from one asset management project (mockup "Request"). */
  interface Props {
    /** Null while the group's assets load. */
    assets: AssetItem[] | null;
    picked: Record<string, number>;
    onPick: (id: string, count: number) => void;
  }

  let { assets, picked, onPick }: Props = $props();

  let filter = $state('');
  const shown = $derived(
    (assets ?? []).filter((a) => a.name.toLowerCase().includes(filter.trim().toLowerCase())),
  );
  const many = (a: AssetItem) => a.counting !== 'booked' && a.count > 1;
</script>

<div class="as-field">
  <span>{t('What you need')}</span>
  {#if (assets?.length ?? 0) > 6}
    <input type="search" placeholder={t('Filter its commons')} bind:value={filter} />
  {/if}
</div>
{#if assets === null}
  <p class="as-sheet-note">{t('Loading its commons…')}</p>
{:else if assets.length === 0}
  <p class="as-sheet-note">{t('Nothing here can be requested yet.')}</p>
{:else}
  <ul class="as-pick">
    {#each shown as a (a.id)}
      {@const on = (picked[a.id] ?? 0) > 0}
      {@const s = assetState(a)}
      <li class:on>
        <label>
          <input
            type="checkbox"
            checked={on}
            onchange={(e) => onPick(a.id, e.currentTarget.checked ? 1 : 0)}
          />
          <span class="as-pick-name">{a.name}</span>
          <span class={`as-st as-${s.tone}`}><i aria-hidden="true"></i>{t(s.label)}</span>
        </label>
        {#if on && many(a)}
          <input
            class="as-pick-count"
            type="number"
            min="1"
            max={a.count}
            aria-label={t('How many {name}', { name: a.name })}
            value={picked[a.id]}
            oninput={(e) =>
              onPick(a.id, Math.max(1, Math.min(a.count, Number(e.currentTarget.value) || 1)))}
          />
        {/if}
      </li>
    {/each}
  </ul>
{/if}
