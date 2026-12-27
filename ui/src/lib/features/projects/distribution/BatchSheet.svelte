<script lang="ts">
  import { untrack } from 'svelte';
  import BatchPic from './BatchPic.svelte';
  import { t } from '#lib/i18n/index.ts';
  import SegmentedChoice from '#lib/components/SegmentedChoice.svelte';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { toCover } from '#lib/components/people/avatar.ts';
  import { ruleLabel, type ShareRule } from '#lib/domain/distribution.ts';
  import type { ProjectCard } from '#lib/domain/projects.ts';
  import {
    ITEM_MAX,
    UNIT_MAX,
    batchReady,
    emptyBatchForm,
    type BatchForm,
    type StockItem,
  } from '#lib/domain/stock.ts';
  import { explain } from '#lib/services/errors.ts';
  import { searchProjects } from '#lib/services/links.ts';
  import { putScopeImage } from '#lib/services/scopeImages.ts';
  import { proposeBatch, type Here } from '#lib/services/stock.ts';

  import BatchTerms from './BatchTerms.svelte';
  import FollowPick from './FollowPick.svelte';

  import '#lib/components/styles/ux/assetsheet.css';

  /**
   * "Produced for distribution" (mockup screens 4 and 9), from the + menu: any member says what
   * was made, with a photo, the amount and unit, an optional use-by date, and one of the plan's
   * methods. A delivery names the project it goes to and how it gets there. Members vote on it.
   */
  interface Props {
    open: boolean;
    here: Here;
    methods: ShareRule[];
    /** Batches the new one may follow (`followable`). */
    earlier: StockItem[];
    onClose: () => void;
    onDone: () => void;
  }

  let { open, here, methods, earlier, onClose, onDone }: Props = $props();

  /** More of something in stock: same item and unit, its method if the plan still allows it. */
  function pick(s: StockItem | null): void {
    form.follows = s?.id ?? null;
    if (!s) return void (form.item = '');
    form.item = s.batch.item;
    form.unit = s.batch.unit;
    if (s.batch.method && methods.includes(s.batch.method)) form.method = s.batch.method;
  }

  let form = $state<BatchForm>(emptyBatchForm([]));
  let query = $state('');
  let found = $state<ProjectCard[]>([]);
  let busy = $state(false);
  let error = $state<string>();

  $effect(() => {
    if (open) {
      // Only on opening: the page re-reads its stock every 30 s, which emptied a half-filled form.
      form = emptyBatchForm(untrack(() => methods));
      error = undefined;
    }
  });
  $effect(() => {
    const q = query.trim();
    if (q.length < 2 || form.to) return void (found = []);
    void searchProjects(q, here.id).then((p) => (found = q === query.trim() ? p : found));
  });

  async function submit(): Promise<void> {
    if (!batchReady(form) || busy) return;
    busy = true;
    error = undefined;
    try {
      const photo = form.photo ? await putScopeImage(await toCover(form.photo)) : null;
      await proposeBatch(here, form, photo);
      onDone();
    } catch (e) {
      error = explain(e);
    } finally {
      busy = false;
    }
  }
</script>

{#snippet actions()}
  <div class="sheet-actions">
    <button class="sheet-submit" type="button" disabled={!batchReady(form) || busy} onclick={submit}
      >{t('Propose')}</button
    >
  </div>
{/snippet}

<OverlaySheet
  {open}
  title={t('Produced for distribution')}
  rootClass="assets-sheet"
  footer={actions}
  {onClose}
>
  <label class="batch-photo">
    <BatchPic file={form.photo} big />
    <span>
      <b>{form.photo ? t('Change photo') : t('Add a photo')}</b>
      <small>{t('Show what was made. Optional.')}</small>
    </span>
    <input
      type="file"
      accept="image/*"
      onchange={(e) => (form.photo = e.currentTarget.files?.[0] ?? null)}
    />
  </label>
  {#if earlier.length > 0}
    <FollowPick {earlier} follows={form.follows} onPick={pick} />
  {/if}
  {#if form.follows === null}
    <label class="as-field"
      ><span>{t('What')}</span><input
        bind:value={form.item}
        maxlength={ITEM_MAX}
        placeholder={t('Veggie boxes')}
      /></label
    >
  {/if}
  <div class="as-dates">
    <label class="as-field"
      ><span>{t('Amount')}</span><input bind:value={form.amount} inputmode="numeric" /></label
    >
    <label class="as-field"
      ><span>{t('Unit')}</span><input
        bind:value={form.unit}
        maxlength={UNIT_MAX}
        placeholder={t('boxes, kg, jars')}
      /></label
    >
  </div>
  <BatchTerms bind:form />
  <label class="as-field"
    ><span>{t('Use by (optional)')}</span><input type="date" bind:value={form.useBy} /></label
  >
  <label class="as-field">
    <span>{t('How it’s shared')}</span>
    <select bind:value={form.method}>
      {#if methods.length !== 1}<option value="">{t('Pick one')}</option>{/if}
      {#each methods as m (m)}<option value={m}>{ruleLabel(m)}</option>{/each}
    </select>
  </label>
  {#if form.method === 'deliver'}
    <div class="as-field">
      <span>{t('Goes to')}</span>
      {#if form.to}
        <button class="batch-to" type="button" onclick={() => (form.to = null)}
          >{form.to.name} <small>{t('Change')}</small></button
        >
      {:else}
        <input bind:value={query} placeholder={t('Search projects, such as a warehouse')} />
        {#each found as p (p.id)}
          <button
            class="batch-to"
            type="button"
            onclick={() => ((form.to = { id: p.id, name: p.title }), (query = ''))}
            >{p.title}</button
          >
        {/each}
      {/if}
    </div>
    <div class="as-field">
      <span>{t('Getting it there')}</span>
      <SegmentedChoice
        value={form.service ? 'service' : 'us'}
        ariaLabel={t('Getting it there')}
        options={[
          { value: 'us', label: t('We deliver it') },
          { value: 'service', label: t('Delivery service') },
        ]}
        onChange={(v) => (form.service = v === 'service')}
      />
    </div>
  {/if}
  <p class="as-sheet-note">
    {form.method === 'deliver'
      ? t(
          'Members vote on it, project and delivery included. Then plan the drop-off, or ask a delivery service.',
        )
      : t(
          'Members vote to confirm it. Once confirmed it’s in stock as its own item, dated today, with its own list.',
        )}
  </p>
  {#if error}<p class="as-sheet-error" role="alert">{error}</p>{/if}
</OverlaySheet>
