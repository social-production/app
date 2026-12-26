<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import CommonsHowSheet from '#lib/components/assets/CommonsHowSheet.svelte';
  import EmptyState from '#lib/components/empty/EmptyState.svelte';
  import ThingFilters from '#lib/components/assets/ThingFilters.svelte';
  import ThingRows from '#lib/components/assets/ThingRows.svelte';
  import ThingSheet from '#lib/components/assets/ThingSheet.svelte';
  import {
    EMPTY_FILTER,
    PAGE_SIZE,
    matches,
    pageOf,
    type AssetFilter,
  } from '#lib/domain/assetTable.ts';
  import { scopeImageUrl } from '#lib/services/scopeImages.ts';
  import type { ManagerRow, NetworkAsset } from '#lib/services/networkAssets.ts';

  /**
   * The Assets tab of More › Assets (approved mockups "Main" and "MainPhone", 3 Dec): every
   * asset the network holds, searchable and filtered by type, status and managing project, ten
   * to a page. A row opens its details, where it can be requested, with the ways to the project that
   * keeps it and to its legal holder (owner, 24 Dec 2026).
   */
  interface Props {
    assets: NetworkAsset[];
    managers: ManagerRow[];
  }

  let { assets, managers }: Props = $props();

  let filter = $state({ ...EMPTY_FILTER });
  let page = $state(0);
  let how = $state(false);

  const found = $derived(assets.filter((a) => matches(a, filter)));
  const shown = $derived(pageOf(found, page));
  const set = (next: AssetFilter) => ((filter = next), (page = 0));
  let opened = $state<string | null>(null);
  const thing = $derived(assets.find((a) => a.id === opened));
</script>

{#if !assets.length}
  <EmptyState
    icon="tool"
    title={t('Nothing is shared here yet')}
    text={t(
      'This is where tools, vehicles, buildings and land that belong to everyone will show up, ready to borrow or use.',
    )}
  >
    <button class="empty-action primary" type="button" onclick={() => (how = true)}
      >{t('How sharing starts')}</button
    >
  </EmptyState>
{:else}
  <ThingFilters things={assets} {filter} onFilter={set} />
  {#if managers.length > 1}
    <div class="nat-filters">
      <select
        aria-label={t('Commons management project')}
        value={filter.manager}
        onchange={(e) => set({ ...filter, manager: e.currentTarget.value })}
      >
        <option value="">{t('Any group')}</option>
        {#each managers as m (m.id)}<option value={m.id}>{m.title}</option>{/each}
      </select>
    </div>
  {/if}
{/if}

{#if assets.length && !found.length}
  <p class="assets-soft">{t('Nothing matches. Try another word or filter.')}</p>
{:else if assets.length}
  <ThingRows things={shown.rows} photoUrl={scopeImageUrl} onOpen={(id) => (opened = id)} />
  {#if found.length > PAGE_SIZE}
    <div class="nat-pager">
      <span>{t('{from}–{to} of {n}', { from: shown.from, to: shown.to, n: found.length })}</span>
      <span>
        <button type="button" disabled={shown.from <= 1} onclick={() => (page = page - 1)}
          >{t('Previous')}</button
        >
        <button type="button" disabled={shown.to >= found.length} onclick={() => (page = page + 1)}
          >{t('Next')}</button
        >
      </span>
    </div>
  {/if}
{/if}

{#if how}<CommonsHowSheet about="sharing" onClose={() => (how = false)} />{/if}
{#if thing}
  <ThingSheet
    {thing}
    manager={thing.manager}
    managerHref={`${resolve('/projects/[id]', { id: thing.manager })}?tab=assets`}
    holderHref={resolve('/assets/bodies/[id]', { id: thing.holderId })}
    photoUrl={scopeImageUrl}
    onClose={() => (opened = null)}
  />
{/if}
