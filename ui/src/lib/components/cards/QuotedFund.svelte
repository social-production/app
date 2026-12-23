<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { LIVE_STAGES, money, STAGE_LABELS } from '#lib/domain/assets.ts';
  import type { FundLine } from '#lib/domain/funds.ts';

  import QuotedCard from './QuotedCard.svelte';
  import { quoteSource, type QuotedSpace } from './quoteSource.ts';

  import '#lib/components/styles/ux/fundline.css';
  import '#lib/components/styles/ux/quotecard.css';

  /**
   * A fund shared in a post (owner, 23 Dec 2026: it showed the project that holds it, "not the
   * donation progress bar"): what it is for, how much is raised now, its bar and Donate, on the
   * feed and on the post's page. Donate opens right here (DonateHost).
   */
  let { id, href, fund: fundId }: { id: string; href: string; fund: string } = $props();

  const source = quoteSource();
  let fund = $state<FundLine | null>();
  let space = $state<QuotedSpace | null>(null);

  $effect(() => {
    const [at, wanted] = [id, fundId];
    source?.fund?.(at, wanted).then(
      (f) => (fund = f),
      () => (fund = null),
    );
    void source?.summary(at).then(
      (s) => (space = s),
      () => undefined,
    );
  });

  const raising = $derived(fund?.stage === 'raising');
  const pct = $derived(
    fund && fund.total > 0 ? Math.min(100, Math.round((fund.raised / fund.total) * 100)) : 0,
  );

  function donate(e: MouseEvent): void {
    e.stopPropagation();
    e.preventDefault();
    window.dispatchEvent(
      new CustomEvent('sp:donate', {
        detail: { space: id, fund: fundId, title: space?.title ?? '' },
      }),
    );
  }
</script>

{#if fund === null}
  <QuotedCard {id} {href} />
{:else}
  <span class="quoted-card quoted-fund">
    <a class="quoted-link" {href} onclick={(e) => e.stopPropagation()}>
      <span class="quoted-copy">
        <small>{t('Fund')}{space ? ` · ${space.title}` : ''}</small>
        <strong>{fund?.title ?? '…'}</strong>
      </span>
      <span class="fact-fund-rail" aria-hidden="true"
        ><i
          class={`fund-${raising ? (fund?.band ?? 'low') : 'full'}`}
          style={`width:${fund && !raising && LIVE_STAGES.includes(fund.stage) ? 100 : pct}%`}
        ></i></span
      >
      <span class="quoted-fund-line">
        <span
          >{#if fund}{t('{raised} of {total}', {
              raised: money(fund.raised, fund.currency),
              total: money(fund.total, fund.currency),
            })}{:else}…{/if}</span
        >
        {#if fund && !raising}<em>{t(STAGE_LABELS[fund.stage] ?? fund.stage)}</em>{/if}
      </span>
    </a>
    {#if raising}
      <button class="quoted-fund-give" type="button" onclick={donate}>{t('Donate')}</button>
    {/if}
  </span>
{/if}
