<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import SegmentedChoice from '#lib/components/SegmentedChoice.svelte';
  import AssetPicker from '#lib/components/assets/AssetPicker.svelte';
  import AssetSearchList from '#lib/components/assets/AssetSearchList.svelte';
  import type { AssetItem } from '#lib/domain/assets.ts';
  import { assetManagers, type Manager } from '#lib/services/assetRequests.ts';
  import { inventory } from '#lib/services/assets.ts';
  import { networkAssets, type NetworkAsset } from '#lib/services/networkAssets.ts';

  /** Find what to borrow when no item was tapped (approved mockup "Request", 3 Dec): search
   * everything, or browse one group and tick several of its things. */
  interface Props {
    /** The group that keeps them. */
    manager: string | null;
    /** How many of each, by the item's id. */
    picked: Record<string, number>;
    /** What that group has, for the names. */
    things: AssetItem[];
    /** No group is open to borrow from yet. */
    onNone: () => void;
    onError: (e: unknown) => void;
  }
  let {
    manager = $bindable(),
    picked = $bindable(),
    things = $bindable(),
    onNone,
    onError,
  }: Props = $props();

  let mode = $state<'search' | 'browse'>('search');
  let managers = $state.raw<Manager[] | null>(null);
  let everything = $state.raw<NetworkAsset[] | null>(null);
  /** Null while the group's things load. */
  let assets = $state.raw<AssetItem[] | null>(null);
  /** An item chosen in search, ticked once its group's things load. */
  let wanted: string | null = null;

  $effect(() => {
    networkAssets().then(
      (n) => (everything = n.assets),
      () => (everything = []),
    );
    assetManagers((soFar) => (managers = soFar)).then((m) => {
      managers = m;
      if (!m.length) onNone();
      if (m.length === 1 && m[0]) manager ??= m[0].id;
    }, onError);
  });

  $effect(() => {
    const id = manager;
    [picked, assets, things] = [{}, null, []];
    if (!id) return;
    inventory(id).then((all) => {
      if (id !== manager) return;
      assets = things = all.filter((x) => x.status === 'held');
      if (wanted && things.some((x) => x.id === wanted)) picked = { [wanted]: 1 };
      wanted = null;
    }, onError);
  });

  function choose(a: { id: string; manager: string }): void {
    mode = 'browse';
    // Its group may already be open (the only one): tick it now, as nothing reloads.
    if (manager === a.manager && assets?.some((x) => x.id === a.id)) picked = { [a.id]: 1 };
    else [wanted, manager] = [a.id, a.manager];
  }
</script>

<div class="as-field">
  <SegmentedChoice
    value={mode}
    ariaLabel={t('How to find it')}
    options={[
      { value: 'search', label: t('Search all') },
      { value: 'browse', label: t('Browse a group') },
    ]}
    onChange={(v) => (mode = v)}
  />
</div>
{#if mode === 'search'}
  <AssetSearchList rows={everything} onPick={choose} />
{:else}
  <label class="as-field">
    <span>{t('Commons management project')}</span>
    <select bind:value={manager}>
      <option value={null}>{t('Choose one')}</option>
      {#each managers ?? [] as m (m.id)}
        <option value={m.id}>{m.title} · {m.body.legalName}</option>
      {/each}
    </select>
  </label>
  {#if manager}
    <AssetPicker {assets} {picked} onPick={(id, n) => (picked = { ...picked, [id]: n })} />
  {/if}
{/if}
