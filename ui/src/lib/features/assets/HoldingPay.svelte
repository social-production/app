<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { LeaveGuard } from '#lib/components/actions/leaveGuard.svelte.ts';
  import LeaveDialog from '#lib/components/overlay/LeaveDialog.svelte';
  import StepButtons from '#lib/components/overlay/StepButtons.svelte';
  import PayOptionsFields from '#lib/components/assets/PayOptionsFields.svelte';
  import type { HoldingBody } from '#lib/domain/holding.ts';
  import {
    PAY_KINDS,
    PAY_LABELS,
    bankLines,
    formatPay,
    parsePay,
    payProblem,
    type PayOptions,
  } from '#lib/domain/payOptions.ts';
  import { explain } from '#lib/services/errors.ts';
  import { setHoldingPay } from '#lib/services/holding.ts';

  import '#lib/components/styles/ux/payoptions.css';

  /**
   * How to pay a holding body (ADR 0139, owner 8 Dec): any of a Stripe link, a PayPal link,
   * another payment page and bank details, shown while it is approved or in grace. Its founder
   * and purchasers change them; the network never handles money.
   */
  interface Props {
    body: HoldingBody;
    purchaser: boolean;
    onChanged: () => void;
  }

  let { body, purchaser, onChanged }: Props = $props();

  /** A pay link shows as its site's name, not a long raw address. */
  function hostOf(url: string | undefined): string {
    try {
      return new URL(url ?? '').host.replace(/^www\./, '');
    } catch {
      return url ?? '';
    }
  }

  // No × here, so Cancel stays (ADR 0192).
  const guard = new LeaveGuard();
  let editing = $state(false);
  let draft = $state<PayOptions>({});
  let busy = $state(false);
  let error = $state<string>();

  const live = $derived(body.standing === 'approved' || body.standing === 'grace');
  const options = $derived(parsePay(body.pay));
  const set = $derived(PAY_KINDS.filter((k) => options[k]));

  async function save(): Promise<void> {
    if (payProblem(draft)) return;
    busy = true;
    error = undefined;
    try {
      await setHoldingPay(body.id, formatPay(draft) ?? '');
      editing = false;
      onChanged();
    } catch (e) {
      error = explain(e);
    } finally {
      busy = false;
    }
  }
</script>

<h2 id="pay">{t('How to pay')}</h2>
{#if editing}
  <!-- the fields below show the current options -->
{:else if !set.length}
  <p class="assets-soft">{t('No payment details yet.')}</p>
{:else}
  {#if !live}
    <p class="assets-soft">{t('Donors see these once the network approves this body.')}</p>
  {/if}
  <ul class="hb-pay-list">
    {#each set as k (k)}
      <li>
        <span>{t(PAY_LABELS[k])}</span>
        {#if k === 'bank'}
          <b class="hb-pay">{bankLines(options[k])}</b>
        {:else}
          <a class="assets-link" href={options[k]} rel="noopener noreferrer" target="_blank"
            >{hostOf(options[k])} ↗</a
          >
        {/if}
      </li>
    {/each}
  </ul>
{/if}
<p class="assets-soft small">
  {t('Money goes straight to the body’s own account. Its purchasers record each payment.')}
</p>

{#if purchaser}
  {#if editing}
    <div class="hb-pay-form" {@attach guard.watch}>
      <PayOptionsFields bind:options={draft} />
      <StepButtons
        next={t('Save')}
        disabled={busy || !!payProblem(draft)}
        onNext={save}
        back={t('Cancel')}
        onBack={() => guard.leave(() => (editing = false))}
      />
    </div>
  {:else}
    <button
      class="as-row-action"
      type="button"
      onclick={() => ((draft = { ...options, bank: bankLines(options.bank) }), (editing = true))}
      >{set.length ? t('Change payment options') : t('Add payment options')}</button
    >
  {/if}
  {#if error}<p class="assets-error" role="alert">{error}</p>{/if}
{/if}

<LeaveDialog {guard} />
