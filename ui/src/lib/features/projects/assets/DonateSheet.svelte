<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { money, type FundItem } from '#lib/domain/assets.ts';
  import { shortDate } from '#lib/domain/botReview.ts';
  import { payIsLink, type HoldingBody } from '#lib/domain/holding.ts';
  import { explain } from '#lib/services/errors.ts';
  import { getHoldingBody } from '#lib/services/holding.ts';

  import '#lib/components/styles/ux/assetsheet.css';

  /**
   * Donate to a fund (ADR 0139): the network holds no money. It shows the holding body's own
   * payment page or bank details, with the fund's name as the reference; a purchaser records
   * the payment once the body's account shows it.
   */
  interface Props {
    fund: FundItem | null;
    onClose: () => void;
  }

  let { fund, onClose }: Props = $props();

  let body = $state<HoldingBody | null | undefined>(undefined);
  let error = $state<string>();
  let copied = $state(false);

  $effect(() => {
    const holder = fund?.holder;
    body = undefined;
    copied = false;
    if (!holder) return;
    getHoldingBody(holder).then(
      (b) => (body = b),
      (e: unknown) => ((error = explain(e)), (body = null)),
    );
  });

  const live = $derived(body?.standing === 'approved' || body?.standing === 'grace');
  const pay = $derived(live ? (body?.pay ?? '').trim() : '');

  async function copy(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      copied = false;
    }
  }
</script>

<OverlaySheet open={!!fund} title={t('Donate')} rootClass="assets-sheet" {onClose}>
  {#if fund}
    <p class="as-sheet-lead">
      {t('{title}: {left} still to raise by {date}.', {
        title: fund.title,
        left: money(Math.max(0, fund.total - fund.raised), fund.currency),
        date: shortDate(fund.deadline),
      })}
    </p>
    {#if body === undefined}
      <p class="as-sheet-small">{t('Loading…')}</p>
    {:else if pay && payIsLink(pay)}
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the body's own page -->
      <a class="sheet-submit as-pay-link" href={pay} rel="noopener noreferrer" target="_blank"
        >{t('Pay {body}', { body: body?.legalName ?? '' })}</a
      >
    {:else if pay}
      <p class="as-field-line">
        {t('Pay {body} by bank transfer:', { body: body?.legalName ?? '' })}
      </p>
      <p class="hb-pay">{pay}</p>
    {:else}
      <p class="as-sheet-note">
        {t('{body} hasn’t added payment details yet. Ask its purchasers how to pay.', {
          body: body?.legalName ?? t('The holding body'),
        })}
      </p>
    {/if}
    {#if pay}
      <div class="as-field">
        <span>{t('Reference')}</span>
        <button class="as-row-action" type="button" onclick={() => copy(fund.title)}
          >{fund.title} · {copied ? t('Copied') : t('Copy')}</button
        >
      </div>
    {/if}
    <ol class="as-flow">
      <li>{t('Money goes straight to the holding body’s own account, never to the network.')}</li>
      <li>{t('Its purchasers record your payment. Then the bar moves.')}</li>
      <li>{t('If the fund misses its deadline, everyone is refunded.')}</li>
    </ol>
  {/if}
  {#if error}<p class="as-sheet-error" role="alert">{error}</p>{/if}
</OverlaySheet>
