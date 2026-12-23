<script lang="ts">
  import { locale, t } from '#lib/i18n/index.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { money, type FundItem } from '#lib/domain/assets.ts';
  import { shortDate } from '#lib/domain/botReview.ts';
  import { barParts, donateChoices, typedCents } from '#lib/domain/donate.ts';
  import type { HoldingBody } from '#lib/domain/holding.ts';
  import {
    donationCode,
    parsePay,
    stripeReference,
    withReference,
    type PayKind,
  } from '#lib/domain/payOptions.ts';

  import DonateExtras from './DonateExtras.svelte';
  import DonatePay from './DonatePay.svelte';
  import DonateShare from './DonateShare.svelte';

  import '#lib/components/styles/ux/assetsheet.css';
  import '#lib/components/styles/ux/payoptions.css';
  import '#lib/components/styles/ux/donate.css';

  /**
   * Donate to a fund (ADR 0139, approved mockup "Donate", 3 Dec): the fund and its bar with
   * your gift shown on it, amounts, your name or "a private donor", where the money goes,
   * and Donate. Share is its own button: it needs no donation (owner, 23 Dec 2026). The network holds no money: Donate opens the holding body's own
   * payment page, or a next step with its payment pages, bank details and the reference.
   */
  interface Props {
    fund: FundItem | null;
    /** The fund's holding body: `undefined` while loading, `null` if it can't be read. */
    body: HoldingBody | null | undefined;
    /** The space raising it, for the line above the title. */
    space?: string;
    /** You, when signed in: "Show my username" puts you on the payment (ADR 0158). */
    me?: { agent: string; name: string } | null;
    error?: string | undefined;
    /** Opens a payment page in the app window (or a pop-up); false lets the link open it. */
    onOpen?: (url: string, title: string) => Promise<boolean>;
    /** Shares the fund as a post; answers with the post's id. */
    onShare?: (text: string, fund: FundItem) => Promise<string>;
    onClose: () => void;
  }

  let { fund, body, space = '', me = null, error, onOpen, onShare, onClose }: Props = $props();

  let code = $state('');
  let opened = $state(false);
  let picked = $state(0);
  let other = $state('');
  let named = $state(true);
  let post = $state('');
  let step = $state<'give' | 'pay' | 'thanks' | 'share' | 'shared'>('give');
  /** Where Back goes from writing the post. */
  let from = $state<'give' | 'thanks'>('give');
  let made = $state('');
  let posting = $state(false);
  let shareError = $state('');

  $effect(() => {
    const f = fund;
    [opened, other, shareError, code, step, made] = [false, '', '', donationCode(), 'give', ''];
    const choices = f ? donateChoices(f) : [];
    picked = choices[Math.min(1, choices.length - 1)] ?? 0;
  });

  const choices = $derived(fund ? donateChoices(fund) : []);
  const left = $derived(fund ? Math.max(0, fund.total - fund.raised) : 0);
  const typed = $derived(typedCents(other));
  /** No more than is left to raise: a typed amount above it is capped there. */
  const over = $derived(typed > 0 && left > 0 && typed > left);
  const gift = $derived(Math.min(typed || picked, left || typed || picked));
  const bar = $derived(fund ? barParts(fund, gift) : { now: 0, yours: 0 });
  const live = $derived(body?.standing === 'approved' || body?.standing === 'grace');
  const options = $derived(live ? parsePay(body?.pay) : {});
  const links = $derived((['stripe', 'paypal', 'link'] as PayKind[]).filter((k) => options[k]));
  const donor = $derived(named && me ? me.agent : null);
  const reference = $derived(
    fund ? `${fund.title} · ${code}${donor && me ? ` · @${me.name}` : ''}` : '',
  );
  const href = (k: PayKind) =>
    withReference(options[k] ?? '', fund ? stripeReference(fund.id, code, donor) : code);
  const amount = $derived(fund ? money(gift, fund.currency) : '');
  const kickerLine = $derived(space ? t('Fund · {space}', { space }) : t('Fund'));
  const line = $derived(
    fund
      ? [
          fund.useUp ? t('Used up') : t('Lent and brought back'),
          body ? t('kept by {body}', { body: body.legalName }) : '',
          t('ends {date}', { date: shortDate(fund.deadline) }),
        ]
          .filter(Boolean)
          .join(' · ')
      : '',
  );

  const bodyName = $derived(body?.legalName ?? t('the holding body'));
  const WAY: Record<PayKind, string> = {
    stripe: t('card'),
    paypal: 'PayPal',
    link: t('its payment page'),
    bank: t('bank transfer'),
  };
  /** Only the ways this body takes payment, named: "Card or bank transfer on the next step". */
  const ways = $derived(
    [...links.map((k) => WAY[k]), ...(options.bank ? [t('bank transfer')] : [])].filter(
      (w, i, all) => all.indexOf(w) === i,
    ),
  );
  const hint = $derived(
    ways.length
      ? t('Pay by {ways} on the next step', {
          ways: new Intl.ListFormat(locale(), { type: 'disjunction' }).format(ways),
        })
      : t('How to pay on the next step'),
  );
  /** Only one payment page and no bank details: Donate opens it straight away. */
  const direct = $derived(links.length === 1 && !options.bank ? links[0] : undefined);

  /** Write a post about the fund: that you gave, if you did and show your username. */
  function write(): void {
    if (!fund) return;
    from = step === 'thanks' ? 'thanks' : 'give';
    const title = fund.title;
    post =
      from === 'thanks' && named
        ? t('I gave {amount} to {title}. Can you chip in too?', { amount, title })
        : t('Chip in for {title}!', { title });
    [shareError, step] = ['', 'share'];
  }

  async function send(): Promise<void> {
    if (!fund || !onShare || posting) return;
    [posting, shareError] = [true, ''];
    try {
      made = await onShare(post.trim(), fund);
      step = 'shared';
    } catch {
      shareError = t('Couldn’t share it as a post.');
    } finally {
      posting = false;
    }
  }

  function next(e: MouseEvent): void {
    if (direct) return void donate(e, direct);
    step = 'pay';
  }

  async function donate(e: MouseEvent, k: PayKind): Promise<void> {
    step = 'pay';
    if (!onOpen) return void (opened = true);
    e.preventDefault();
    const url = href(k);
    if (await onOpen(url, t('Donate'))) opened = true;
    else window.open(url, '_blank', 'noopener');
  }
</script>

<OverlaySheet
  open={!!fund}
  title={fund?.title ?? t('Donate')}
  rootClass="assets-sheet donate-sheet"
  {onClose}
>
  {#snippet kicker()}<p class="donate-kicker">{kickerLine}</p>{/snippet}
  {#snippet subtitle()}<p class="donate-line">{line}</p>{/snippet}
  {#if fund && step === 'pay'}
    <DonatePay
      {options}
      {links}
      {href}
      {amount}
      body={bodyName}
      {reference}
      {code}
      {opened}
      onPay={(e, k) => void donate(e, k)}
    />
  {:else if fund && (step === 'thanks' || step === 'share' || step === 'shared')}
    <DonateShare {step} {amount} body={bodyName} bind:post {made} />
  {:else if fund}
    <div class="donate-bar" aria-hidden="true">
      <i class={`fund-${fund.band}`} style={`width:${bar.now}%`}></i>
      <i class="donate-yours" style={`inset-inline-start:${bar.now}%;width:${bar.yours}%`}></i>
    </div>
    <p class="donate-key" aria-hidden="true">
      {#if fund.raised > 0}<span><i class={`fund-${fund.band}`}></i>{t('Raised')}</span>{/if}
      {#if gift}<span><i class="donate-yours"></i>{t('Your gift')}</span>{/if}
    </p>
    <p class="donate-sum">
      <span
        ><b>{money(fund.raised, fund.currency)}</b>
        {t('of {total}', { total: money(fund.total, fund.currency) })}
        {#if gift}<span class="donate-soft"
            >· {t('yours would make it {n}', { n: money(fund.raised + gift, fund.currency) })}</span
          >{/if}</span
      >
      <span class="donate-soft">{t('{n} to go', { n: money(left, fund.currency) })}</span>
    </p>

    <span class="donate-label">{t('Amount')}</span>
    <div class="donate-amounts" role="group" aria-label={t('Amount')}>
      {#each choices as c (c)}
        <button
          type="button"
          class:on={!other && picked === c}
          aria-pressed={!other && picked === c}
          onclick={() => ([picked, other] = [c, ''])}>{money(c, fund.currency)}</button
        >
      {/each}
    </div>
    <label class="donate-label" for="donate-other">{t('Other amount')}</label>
    <input
      id="donate-other"
      class="donate-input"
      inputmode="decimal"
      placeholder={money(0, fund.currency).replace(/[\d.,\s]/g, '') || fund.currency}
      bind:value={other}
    />
    {#if over}
      <p class="donate-cap" role="status">
        {t('Only {left} is left to raise, so your gift is {left}.', {
          left: money(left, fund.currency),
        })}
      </p>
    {/if}

    {#if me}<DonateExtras bind:named body={body?.legalName ?? t('The holding body')} />{/if}

    <div class="donate-where">
      <b>{t('Where your money goes')}</b>
      <span>
        {t(
          links[0] === 'stripe' && options.bank
            ? 'Straight to {body}’s own bank account (by card through Stripe, or by bank transfer), never to the network. It counts on the bar once it’s confirmed. If the fund misses {date}, you get it all back. It can only be spent on {title}.'
            : links[0] === 'stripe'
              ? 'Straight to {body}’s bank account through Stripe, never to the network. It counts on the bar once Stripe confirms it. If the fund misses {date}, you get it all back. It can only be spent on {title}.'
              : 'Straight to {body}’s own account, never to the network. It counts on the bar once its purchasers record it. If the fund misses {date}, you get it all back. It can only be spent on {title}.',
          { body: bodyName, date: shortDate(fund.deadline), title: fund.title },
        )}
      </span>
    </div>

    {#if body === undefined}<p class="as-sheet-small">{t('Loading…')}</p>{/if}
    <p class="donate-hint">{hint}</p>
  {/if}
  {#if error}<p class="as-sheet-error" role="alert">{error}</p>{/if}
  {#if shareError}<p class="as-sheet-error" role="alert">{shareError}</p>{/if}
  {#snippet footer()}
    {#if fund}
      <div class="sheet-actions">
        {#if step === 'pay'}
          {@render plain(t('Back'), () => (step = 'give'))}
          {@render main(t('I’ve paid'), () => (step = 'thanks'))}
        {:else if step === 'share'}
          {@render plain(t('Back'), () => (step = from))}
          {@render main(posting ? t('Posting...') : t('Post [action]'), send, posting)}
        {:else if step === 'shared'}
          {@render main(t('Done'), onClose)}
        {:else}
          {#if me && onShare}{@render plain(t('Share'), write)}{/if}
          {#if step === 'thanks'}
            {@render main(t('Done'), onClose)}
          {:else}
            {@render main(t('Donate {amount}', { amount }), next, !gift || !body)}
          {/if}
        {/if}
      </div>
    {/if}
  {/snippet}
</OverlaySheet>

{#snippet plain(label: string, act: () => void)}
  <button class="sheet-back" type="button" onclick={act}>{label}</button>
{/snippet}
{#snippet main(label: string, act: (e: MouseEvent) => void, off = false)}
  <button class="sheet-submit" type="button" disabled={off} onclick={act}>{label}</button>
{/snippet}
