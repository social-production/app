<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import FactIcon from '#lib/components/detail/FactIcon.svelte';
  import { LIVE_STAGES, money, STAGE_LABELS } from '#lib/domain/assets.ts';
  import type { FundLine } from '#lib/domain/funds.ts';

  import '#lib/components/styles/ux/detailfacts.css';
  import '#lib/components/styles/ux/fundline.css';

  /**
   * A fund, drawn the same everywhere (owner, 23 Dec 2026, mockup "Funds" option B): its name,
   * what is raised, a thin bar coloured by how full it is, and a Donate button. In a feed card,
   * a post that shares it and a project's Details tab. The words open the project's Commons tab.
   */
  interface Props {
    /** Absent while it is being read. */
    fund: Omit<FundLine, 'donors' | 'deadline'> | undefined;
    /** The project's page. */
    href: string;
    space: string;
    title: string;
  }
  let { fund, href, space, title }: Props = $props();

  const page = $derived(`${href.replace(/\?.*$/, '')}?tab=assets`);
  const raising = $derived(fund?.stage === 'raising');
  const funded = $derived(!!fund && !raising && LIVE_STAGES.includes(fund.stage));
  const pct = $derived(
    fund && fund.total > 0 ? Math.min(100, Math.round((fund.raised / fund.total) * 100)) : 0,
  );
  const sub = $derived.by(() => {
    if (!fund) return '…';
    if (fund.stage === 'buying' || fund.stage === 'check_receipt') return t('Funded, being bought');
    const raised = t('{raised} of {total}', {
      raised: money(fund.raised, fund.currency),
      total: money(fund.total, fund.currency),
    });
    return raising ? raised : `${raised} · ${t(STAGE_LABELS[fund.stage] ?? fund.stage)}`;
  });

  /** Opens the Donate sheet right here (DonateHost); in a new tab the link opens it there. */
  function donate(e: MouseEvent): void {
    e.stopPropagation();
    if (!fund || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    window.dispatchEvent(new CustomEvent('sp:donate', { detail: { space, fund: fund.id, title } }));
  }
</script>

<div class="fact-row fund-row">
  <span class="fact-icon"><FactIcon name="fund" /></span>
  <a class="fact-text" href={page} onclick={(e) => e.stopPropagation()}>
    <strong>{fund?.title ?? '…'}</strong>
    <small>{sub}</small>
    <span class="fund-rail" aria-hidden="true"
      ><i
        class={`fund-${funded ? 'full' : (fund?.band ?? 'low')}`}
        style={`width:${funded ? 100 : pct}%`}
      ></i></span
    >
  </a>
  {#if fund && raising}
    <a
      class="fund-give"
      role="button"
      href={`${page}&donate=${encodeURIComponent(fund.id)}`}
      aria-label={`${t('Donate')}: ${fund.title}`}
      onclick={donate}>{t('Donate')}</a
    >
  {/if}
</div>
