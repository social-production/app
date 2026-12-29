<script lang="ts">
  import Loading from '#lib/components/loading/Loading.svelte';
  import { t } from '#lib/i18n/index.ts';
  import SegmentedChoice from '#lib/components/SegmentedChoice.svelte';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { toCover } from '#lib/components/people/avatar.ts';
  import { THING_KINDS } from '#lib/domain/assetTable.ts';
  import { holdingBodyOf } from '#lib/services/assetRequests.ts';
  import { recordGift } from '#lib/services/assetWrites.ts';
  import { explain } from '#lib/services/errors.ts';
  import { putScopeImage } from '#lib/services/scopeImages.ts';

  import '#lib/components/styles/ux/assetsheet.css';

  /**
   * Record a gift (approved mockup "Group", 3 Dec; ADR 0136): a member receives donated goods,
   * adds a photo, and members vote that they're here before they count.
   */
  interface Props {
    open: boolean;
    /** The asset management project. */
    space: string;
    onClose: () => void;
    onDone: () => void;
  }

  let { open, space, onClose, onDone }: Props = $props();

  let holder = $state<string | null | undefined>(undefined);
  let name = $state('');
  let category = $state('tools');
  let counting = $state<'each' | 'quantity'>('each');
  let count = $state(1);
  let unit = $state('');
  let description = $state('');
  let photo = $state<File | null>(null);
  let busy = $state(false);
  let error = $state<string>();

  $effect(() => {
    if (!open || holder !== undefined) return;
    holdingBodyOf(space).then(
      (body) => (holder = body?.id ?? null),
      (e: unknown) => (error = explain(e)),
    );
  });

  const ready = $derived(
    !!holder && name.trim() !== '' && count >= 1 && (counting === 'each' || unit.trim() !== ''),
  );

  async function submit(): Promise<void> {
    if (!ready || !holder || busy) return;
    busy = true;
    error = undefined;
    try {
      const photos = photo ? [await putScopeImage(await toCover(photo))] : [];
      await recordGift({
        manager: space,
        holder,
        name,
        category,
        counting,
        count,
        unit,
        description,
        photos,
      });
      onDone();
    } catch (e) {
      error = explain(e);
    } finally {
      busy = false;
    }
  }
</script>

{#snippet actions()}
  {#if holder === undefined && !error}
    <Loading />
  {/if}
  <div class="sheet-actions">
    <button class="sheet-submit" type="button" disabled={!ready || busy} onclick={submit}
      >{t('Send for votes')}</button
    >
  </div>
{/snippet}

<OverlaySheet
  {open}
  title={t('Record a gift')}
  rootClass="assets-sheet"
  footer={holder === null ? undefined : actions}
  {onClose}
>
  <p class="as-sheet-lead">
    {t('Received something? Add it here with a photo. It counts once members vote it’s here.')}
  </p>
  {#if holder === null}
    <p class="as-sheet-note">
      {t(
        'This project isn’t linked to an approved holding body, so it can’t take in commons items.',
      )}
    </p>
  {:else}
    <label class="as-field"
      ><span>{t('What it is')}</span><input bind:value={name} maxlength="120" /></label
    >
    <label class="as-field">
      <span>{t('Kind')}</span>
      <select bind:value={category}>
        {#each THING_KINDS as k (k.value)}<option value={k.value}>{t(k.label)}</option>{/each}
      </select>
    </label>
    <div class="as-field">
      <span>{t('Counted')}</span>
      <SegmentedChoice
        value={counting}
        ariaLabel={t('Counted')}
        options={[
          { value: 'each', label: t('One by one') },
          { value: 'quantity', label: t('By quantity') },
        ]}
        onChange={(v) => (counting = v)}
      />
    </div>
    <div class="as-dates">
      <label class="as-field"
        ><span>{t('How many')}</span><input type="number" min="1" bind:value={count} /></label
      >
      {#if counting === 'quantity'}
        <label class="as-field"
          ><span>{t('Unit')}</span><input
            bind:value={unit}
            maxlength="20"
            placeholder={t('kg, litres, punnets')}
          /></label
        >
      {/if}
    </div>
    <label class="as-field"
      ><span>{t('Who gave it, and its condition (optional)')}</span><input
        bind:value={description}
        maxlength="500"
      /></label
    >
    <label class="as-field">
      <span>{t('Photo')}</span>
      <input
        type="file"
        accept="image/*"
        onchange={(e) => (photo = e.currentTarget.files?.[0] ?? null)}
      />
    </label>
  {/if}
  {#if error}<p class="as-sheet-error" role="alert">{error}</p>{/if}
</OverlaySheet>
