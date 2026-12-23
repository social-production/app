<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import SegmentedChoice from '#lib/components/SegmentedChoice.svelte';
  import { GETTING_LABELS, type Getting } from '#lib/domain/assets.ts';

  /** "Getting it there" on a request (LAUNCH A3): collect, delivery, or fund the delivery,
   * with what happens next for the last two. */
  interface Props {
    value: Getting;
    onChange: (v: Getting) => void;
    /** Whether a fund can pay for the delivery: only a project can start one. */
    funds?: boolean;
  }

  let { value, onChange, funds = true }: Props = $props();
</script>

<div class="as-field">
  <span>{t('Getting it there')}</span>
  <SegmentedChoice
    {value}
    ariaLabel={t('Getting it there')}
    options={(funds
      ? (['Collect', 'Delivery', 'Fund'] as const)
      : (['Collect', 'Delivery'] as const)
    ).map((v) => ({
      value: v,
      label: GETTING_LABELS[v],
    }))}
    {onChange}
  />
  {#if value !== 'Collect'}
    <small class="as-hint"
      >{value === 'Delivery'
        ? t('Once it passes, ask a delivery service from its Services page.')
        : t('Next you start a fund for the delivery, so people can chip in.')}</small
    >
  {/if}
</div>
