<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { payProblem, type PayOptions } from '#lib/domain/payOptions.ts';

  import '#lib/components/styles/ux/payoptions.css';

  /**
   * A holding body's ways to be paid (owner, 8 Dec): fill any of them. Donate shows each one
   * that's set. Money goes straight to the body's own accounts, never through the network.
   */
  interface Props {
    options: PayOptions;
  }

  let { options = $bindable() }: Props = $props();

  const problem = $derived(payProblem(options));
</script>

<fieldset class="pay-fields">
  <legend>{t('How people pay it')}</legend>
  <p class="pay-hint">
    {t('Add any you have. Donate shows each one, and money goes straight to your own account.')}
  </p>
  <label>
    <span>{t('Stripe payment link')}</span>
    <input
      bind:value={options.stripe}
      type="url"
      inputmode="url"
      placeholder="https://buy.stripe.com/…"
    />
    <small>{t('In Stripe: Payment Links › New › “Let customers choose what to pay”.')}</small>
  </label>
  <label>
    <span>{t('PayPal link')}</span>
    <input
      bind:value={options.paypal}
      type="url"
      inputmode="url"
      placeholder="https://paypal.me/…"
    />
  </label>
  <label>
    <span>{t('Another payment page')}</span>
    <input bind:value={options.link} type="url" inputmode="url" placeholder="https://" />
  </label>
  <label>
    <span>{t('Bank details')}</span>
    <textarea
      bind:value={options.bank}
      rows="3"
      placeholder={t('Account name, BSB and account number (or IBAN)')}></textarea>
  </label>
  {#if problem}<p class="pay-problem" role="alert">{t(problem)}</p>{/if}
</fieldset>
