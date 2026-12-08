<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { money, type FundItem } from '#lib/domain/assets.ts';
  import { shortDate } from '#lib/domain/botReview.ts';
  import type { HoldingBody } from '#lib/domain/holding.ts';
  import {
    PAY_LABELS,
    bankLines,
    donationCode,
    parsePay,
    stripeReference,
    withReference,
    type PayKind,
  } from '#lib/domain/payOptions.ts';

  import '#lib/components/styles/ux/assetsheet.css';

  import '#lib/components/styles/ux/payoptions.css';

  /**
   * Donate to a fund (ADR 0139): the network holds no money. It shows the holding body's own
   * payment page or bank details, with the fund's name as the reference; a purchaser records
   * the payment once the body's account shows it.
   */
  interface Props {
    fund: FundItem | null;
    /** The fund's holding body: `undefined` while loading, `null` if it can't be read. */
    body: HoldingBody | null | undefined;
    error?: string | undefined;
    /** Opens a payment page in the app window (or a pop-up); false lets the link open it. */
    onOpen?: (url: string, title: string) => Promise<boolean>;
    onClose: () => void;
  }

  let { fund, body, error, onOpen, onClose }: Props = $props();

  let copied = $state(false);
  let code = $state('');
  let opened = $state(false);

  $effect(() => {
    void fund;
    copied = false;
    opened = false;
    code = donationCode();
  });

  const reference = $derived(fund ? `${fund.title} · ${code}` : '');
  const href = (k: PayKind) =>
    withReference(options[k] ?? '', fund ? stripeReference(fund.id, code) : code);

  async function open(e: MouseEvent, k: PayKind): Promise<void> {
    if (!onOpen) return void (opened = true);
    e.preventDefault();
    const url = href(k);
    if (await onOpen(url, t('Donate'))) opened = true;
    else window.open(url, '_blank', 'noopener');
  }

  const live = $derived(body?.standing === 'approved' || body?.standing === 'grace');
  const options = $derived(live ? parsePay(body?.pay) : {});
  const links = $derived((['stripe', 'paypal', 'link'] as PayKind[]).filter((k) => options[k]));
  const pay = $derived(links.length > 0 || !!options.bank);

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
    {:else if pay}
      <p class="as-field-line">{t('Pay {body} directly:', { body: body?.legalName ?? '' })}</p>
      <!-- eslint-disable svelte/no-navigation-without-resolve -- the body's own pages -->
      {#each links as k, i (k)}
        <a
          class="as-pay-link {i === 0 ? 'sheet-submit' : 'sheet-cancel'}"
          href={href(k)}
          rel="noopener noreferrer"
          target="_blank"
          onclick={(e) => void open(e, k)}>{t(PAY_LABELS[k])}</a
        >
      {/each}
      <!-- eslint-enable svelte/no-navigation-without-resolve -->
      {#if options.bank}
        <p class="as-field-line">{t('Or by bank transfer:')}</p>
        <p class="hb-pay">{bankLines(options.bank)}</p>
      {/if}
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
        <button class="as-row-action" type="button" onclick={() => copy(reference)}
          >{reference} · {copied ? t('Copied') : t('Copy')}</button
        >
      </div>
    {/if}
    {#if opened}
      <p class="as-sheet-note" role="status">
        {t(
          'Paid? Your code is {code}. The body’s purchasers match it to your payment and record it, then the bar moves.',
          { code },
        )}
      </p>
    {/if}
    <ol class="as-flow">
      <li>{t('Money goes straight to the holding body’s own account, never to the network.')}</li>
      <li>{t('Its purchasers record your payment. Then the bar moves.')}</li>
      <li>{t('If the fund misses its deadline, everyone is refunded.')}</li>
    </ol>
  {/if}
  {#if error}<p class="as-sheet-error" role="alert">{error}</p>{/if}
</OverlaySheet>
