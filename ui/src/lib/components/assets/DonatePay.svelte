<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { PAY_LABELS, bankLines, type PayKind, type PayOptions } from '#lib/domain/payOptions.ts';

  /**
   * The Donate sheet's second step (ADR 0158): after choosing an amount you pay the holding
   * body. Its payment pages as buttons, its bank details, and the reference to put on the
   * payment, so its purchasers can match it.
   */
  interface Props {
    options: PayOptions;
    links: PayKind[];
    href: (k: PayKind) => string;
    amount: string;
    body: string;
    reference: string;
    code: string;
    opened: boolean;
    onPay: (e: MouseEvent, k: PayKind) => void;
  }

  let { options, links, href, amount, body, reference, code, opened, onPay }: Props = $props();

  let copied = $state(false);

  async function copy(): Promise<void> {
    copied = await navigator.clipboard.writeText(reference).then(
      () => true,
      () => false,
    );
  }
</script>

<div class="donate-pay">
  <p class="donate-pay-head">{t('Pay {amount} to {body}', { amount, body })}</p>
  {#if !links.length && !options.bank}
    <p class="as-sheet-note">
      {t('{body} hasn’t added payment details yet. Ask its purchasers how to pay.', { body })}
    </p>
  {:else}
    {#if links.length}
      <div class="donate-others">
        {#each links as k, i (k)}
          <a
            class:first={i === 0}
            href={href(k)}
            rel="noopener noreferrer"
            target="_blank"
            onclick={(e) => onPay(e, k)}>{t(PAY_LABELS[k])}</a
          >
        {/each}
      </div>
    {/if}
    {#if options.bank}
      <p class="donate-label">{t('Bank transfer')}</p>
      <p class="hb-pay">{bankLines(options.bank)}</p>
    {/if}
    <p class="donate-label">{t('Reference')}</p>
    <div class="donate-ref-row">
      <span class="donate-ref">{reference}</span>
      <button class="donate-copy" type="button" onclick={copy}
        >{copied ? t('Copied') : t('Copy')}</button
      >
    </div>
    <p class="donate-soft donate-pay-note">
      {t('Put it on your payment so {body}’s purchasers can match it and the bar moves.', {
        body,
      })}
    </p>
  {/if}
  {#if opened}
    <p class="as-sheet-note" role="status">
      {t(
        'Paid? Your code is {code}. The body’s purchasers match it to your payment and record it, then the bar moves.',
        { code },
      )}
    </p>
  {/if}
</div>
