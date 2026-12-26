<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { freeLabel, LIMITS_GB, SUGGESTED_GB, type ChargingHelp } from '#lib/domain/charging.ts';

  import '#lib/components/styles/ux/charging.css';

  /** How much space helping while charging may take (ADR 0183). Applies with Save. */
  interface Props {
    help: ChargingHelp;
    onChoose: (limitGb: number) => void;
    onClose: () => void;
  }
  let { help, onChoose, onClose }: Props = $props();

  // The sheet is made anew each time it opens.
  // svelte-ignore state_referenced_locally
  let limit = $state(help.limitGb);
</script>

<OverlaySheet open title={t('Use at most')} rootClass="help-sheet charging-sheet" {onClose}>
  <div role="radiogroup" aria-label={t('Use at most')}>
    {#each LIMITS_GB as gb (gb)}
      <label class="charging-limit">
        <input type="radio" name="charging-limit" value={gb} bind:group={limit} />
        <span>{t('{n} GB', { n: gb })}</span>
        {#if gb === SUGGESTED_GB}<small>{t('suggested [size]')}</small>{/if}
      </label>
    {/each}
  </div>
  <p>
    {t('{free} is free on this phone. Helping also pauses when the phone runs low on space.', {
      free: freeLabel(help.freeBytes),
    })}
  </p>
  {#snippet footer()}
    <div class="sheet-actions">
      <button class="sheet-submit" type="button" onclick={() => onChoose(limit)}>{t('Save')}</button
      >
    </div>
  {/snippet}
</OverlaySheet>
