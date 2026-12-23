<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import CommonsHowSheet from '#lib/components/assets/CommonsHowSheet.svelte';
  import EmptyState from '#lib/components/empty/EmptyState.svelte';
  import NetworkAssetTable from '#lib/components/assets/NetworkAssetTable.svelte';
  import {
    EMPTY_FILTER,
    STATUS_FILTERS,
    PAGE_SIZE,
    matches,
    pageOf,
  } from '#lib/domain/assetTable.ts';
  import { GIFT_CATEGORIES } from '#lib/domain/fundForm.ts';
  import type { ManagerRow, NetworkAsset } from '#lib/services/networkAssets.ts';

  /**
   * The Assets tab of More › Assets (approved mockups "Main" and "MainPhone", 3 Dec): every
   * asset the network holds, searchable and filtered by type, status and managing project, ten
   * to a page. A row opens its managing project's Assets tab, where it can be requested.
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
  const href = (a: { manager: string }) =>
    `${resolve('/projects/[id]', { id: a.manager })}?tab=assets`;
  const set = (patch: Partial<typeof filter>) => ((filter = { ...filter, ...patch }), (page = 0));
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
  <div class="nat-filters">
    <input
      class="nat-search"
      type="search"
      aria-label={t('Search the commons')}
      placeholder={t('Search {n} items', { n: assets.length })}
      value={filter.query}
      oninput={(e) => set({ query: e.currentTarget.value })}
    />
    <select
      aria-label={t('Type')}
      value={filter.type}
      onchange={(e) => set({ type: e.currentTarget.value })}
    >
      <option value="">{t('All types')}</option>
      {#each GIFT_CATEGORIES as c (c)}<option value={c}>{t(c)}</option>{/each}
    </select>
    <select
      aria-label={t('Status')}
      value={filter.status}
      onchange={(e) => set({ status: e.currentTarget.value })}
    >
      {#each STATUS_FILTERS as s (s.value)}<option value={s.value}>{t(s.label)}</option>{/each}
    </select>
    {#if managers.length > 1}
      <select
        aria-label={t('Commons management project')}
        value={filter.manager}
        onchange={(e) => set({ manager: e.currentTarget.value })}
      >
        <option value="">{t('Any group')}</option>
        {#each managers as m (m.id)}<option value={m.id}>{m.title}</option>{/each}
      </select>
    {/if}
  </div>
{/if}

{#if assets.length && !found.length}
  <p class="assets-soft">{t('Nothing matches. Try another word or filter.')}</p>
{:else if assets.length}
  <NetworkAssetTable rows={shown.rows} {href} />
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
