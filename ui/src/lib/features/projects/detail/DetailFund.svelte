<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import FactRow from '#lib/components/detail/FactRow.svelte';
  import { LIVE_STAGES, money, type FundItem } from '#lib/domain/assets.ts';
  import { projectFunds } from '#lib/services/assets.ts';

  import FundDonate from '../assets/FundDonate.svelte';

  import '#lib/components/styles/ux/fundline.css';

  /**
   * A project's or event's fund on its Details tab (owner, 19 Dec): a fact row like the date's,
   * for the fund under way that ends first, with the feed card's bar under it. It opens the
   * Donate sheet here.
   */
  let { project, title }: { project: string; title: string } = $props();

  let fund = $state<FundItem | null>(null);
  let donating = $state<FundItem | null>(null);

  $effect(() => {
    const id = project;
    fund = null;
    projectFunds(id).then(
      (all) => {
        if (id !== project) return;
        const live = all
          .filter((f) => LIVE_STAGES.includes(f.stage))
          .sort((a, b) => a.deadline - b.deadline);
        fund = live[0] ?? null;
      },
      () => undefined,
    );
  });

  const funded = $derived(fund?.stage === 'buying' || fund?.stage === 'check_receipt');
  const pct = $derived(
    fund && fund.total > 0 ? Math.min(100, Math.round((fund.raised / fund.total) * 100)) : 0,
  );
  const sub = $derived.by(() => {
    if (!fund) return '';
    if (funded) return t('Funded, being bought');
    const raised = t('{raised} of {total}', {
      raised: money(fund.raised, fund.currency),
      total: money(fund.total, fund.currency),
    });
    return fund.stage === 'raising' ? `${raised} · ${t('Donate')}` : raised;
  });
</script>

{#if fund}
  <FactRow icon="fund" title={fund.title} {sub} onclick={() => (donating = fund)}>
    {#snippet below()}
      <span class="fact-fund-rail" aria-hidden="true"
        ><i class={`fund-${funded ? 'full' : fund?.band}`} style={`width:${funded ? 100 : pct}%`}
        ></i></span
      >
    {/snippet}
  </FactRow>
{/if}
<FundDonate fund={donating} space={project} {title} onClose={() => (donating = null)} />
