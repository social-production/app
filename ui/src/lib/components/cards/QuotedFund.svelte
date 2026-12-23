<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { LIVE_STAGES, money, STAGE_LABELS } from '#lib/domain/assets.ts';
  import type { FundLine } from '#lib/domain/funds.ts';

  import FactRow from '#lib/components/detail/FactRow.svelte';

  import QuotedCard from './QuotedCard.svelte';
  import { quoteSource, type QuotedSpace } from './quoteSource.ts';

  import '#lib/components/styles/ux/detailfacts.css';
  import '#lib/components/styles/ux/fundline.css';
  import '#lib/components/styles/ux/quotecard.css';

  /**
   * A fund shared in a post (owner, 23 Dec 2026), drawn with the same rows as a fund on a
   * project's Details tab: the fund with its bar, which opens Donate right here (DonateHost),
   * then the project it is for.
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
  const done = $derived(!!fund && !raising && LIVE_STAGES.includes(fund.stage));
  const pct = $derived(
    fund && fund.total > 0 ? Math.min(100, Math.round((fund.raised / fund.total) * 100)) : 0,
  );
  const sub = $derived.by(() => {
    if (!fund) return '…';
    const raised = t('{raised} of {total}', {
      raised: money(fund.raised, fund.currency),
      total: money(fund.total, fund.currency),
    });
    return `${raised} · ${raising ? t('Donate') : t(STAGE_LABELS[fund.stage] ?? fund.stage)}`;
  });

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
  <div class="detail-facts quoted-fund">
    <FactRow
      icon="fund"
      title={fund?.title ?? '…'}
      {sub}
      {...raising ? { onclick: donate } : { href, onclick: (e) => e.stopPropagation() }}
    >
      {#snippet below()}
        <span class="fact-fund-rail" aria-hidden="true"
          ><i
            class={`fund-${done ? 'full' : (fund?.band ?? 'low')}`}
            style={`width:${done ? 100 : pct}%`}
          ></i></span
        >
      {/snippet}
    </FactRow>
    {#if space}
      <FactRow
        icon="people"
        title={space.title}
        sub={t('Open the project')}
        href={href.replace(/\?.*$/, '')}
        onclick={(e) => e.stopPropagation()}
      />
    {/if}
  </div>
{/if}
