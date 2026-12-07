<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { payIsLink, type HoldingBody } from '#lib/domain/holding.ts';
  import { explain } from '#lib/services/errors.ts';
  import { setHoldingPay } from '#lib/services/holding.ts';

  /**
   * How to pay a holding body (ADR 0139): its own payment page or bank details, shown while
   * it is approved or in grace. Any purchaser replaces them; the network never handles money.
   */
  interface Props {
    body: HoldingBody;
    purchaser: boolean;
    onChanged: () => void;
  }

  let { body, purchaser, onChanged }: Props = $props();

  let editing = $state(false);
  let draft = $state('');
  let busy = $state(false);
  let error = $state<string>();

  const live = $derived(body.standing === 'approved' || body.standing === 'grace');

  async function save(): Promise<void> {
    busy = true;
    error = undefined;
    try {
      await setHoldingPay(body.id, draft);
      editing = false;
      onChanged();
    } catch (e) {
      error = explain(e);
    } finally {
      busy = false;
    }
  }
</script>

<h2>{t('How to pay')}</h2>
{#if !live}
  <p class="assets-soft">{t('Shown once the network approves this body.')}</p>
{:else if body.pay && payIsLink(body.pay)}
  <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the body's own page -->
  <a class="assets-link" href={body.pay} rel="noopener noreferrer" target="_blank"
    >{t('Its payment page')}</a
  >
{:else if body.pay}
  <p class="hb-pay">{body.pay}</p>
{:else}
  <p class="assets-soft">{t('No payment details yet.')}</p>
{/if}
<p class="assets-soft small">
  {t('Money goes straight to the body’s own account. Its purchasers record each payment.')}
</p>

{#if purchaser}
  {#if editing}
    <label class="hb-pay-edit">
      <span>{t('Payment page or bank details')}</span>
      <input bind:value={draft} maxlength="500" />
    </label>
    <div class="as-actions">
      <button class="assets-cta" type="button" disabled={busy} onclick={save}>{t('Save')}</button>
      <button class="assets-cta alt" type="button" onclick={() => (editing = false)}
        >{t('Cancel')}</button
      >
    </div>
  {:else}
    <button
      class="as-row-action"
      type="button"
      onclick={() => ((draft = body.pay ?? ''), (editing = true))}
      >{t('Change payment details')}</button
    >
  {/if}
  {#if error}<p class="assets-error" role="alert">{error}</p>{/if}
{/if}
