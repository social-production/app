<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { HoldingBody } from '#lib/domain/holding.ts';
  import { explain } from '#lib/services/errors.ts';
  import {
    havePaymentKey,
    paymentKeyHere,
    resharePaymentKey,
    setPaymentKey,
  } from '#lib/services/holding.ts';

  /**
   * A purchaser's read-only Stripe key (ADR 0140 item 3), on the desktop only. It is sealed to
   * each purchaser and stored by every full node; only a purchaser's own device opens a copy.
   * Opening the page quietly gives purchasers who joined since their copy.
   */
  let { body }: { body: HoldingBody } = $props();

  let have = $state<boolean | null>(null);
  let draft = $state('');
  let busy = $state(false);
  let error = $state('');
  let note = $state('');

  $effect(() => {
    const id = body.id;
    if (!paymentKeyHere()) return;
    void (async () => {
      try {
        have = await havePaymentKey(id);
        if (have) await resharePaymentKey(id);
      } catch {
        have = null;
      }
    })();
  });

  async function save(): Promise<void> {
    busy = true;
    error = '';
    try {
      const n = await setPaymentKey(body.id, draft);
      draft = '';
      have = true;
      note = t('Sealed to {n} purchasers.', { n });
    } catch (e) {
      error = explain(e);
    } finally {
      busy = false;
    }
  }
</script>

{#if paymentKeyHere() && have !== null}
  <h2 id="payment-key">{t('Payment key')}</h2>
  <p class="assets-soft">
    {have
      ? t('A read-only key is sealed to you, so this app can confirm Stripe payments.')
      : t(
          'Paste a restricted key from the body’s Stripe account with one permission, Checkout Sessions: Read. It is sealed to each purchaser; nobody else can read it. Opening a project’s Assets tab on this app then records the paid Stripe donations to its funds.',
        )}
  </p>
  <form
    class="hb-key"
    onsubmit={(e) => {
      e.preventDefault();
      void save();
    }}
  >
    <input
      bind:value={draft}
      autocomplete="off"
      aria-label={t('Restricted key')}
      placeholder={t('rk_live_…')}
      spellcheck="false"
      type="password"
    />
    <button disabled={busy || !draft.trim()} type="submit">
      {have ? t('Replace the key') : t('Seal the key')}
    </button>
  </form>
  {#if note}<p class="assets-soft" role="status">{note}</p>{/if}
  {#if error}<p class="assets-error" role="alert">{error}</p>{/if}
{/if}
