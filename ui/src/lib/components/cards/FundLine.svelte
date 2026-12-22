<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { money } from '#lib/domain/assets.ts';
  import type { FundLine } from '#lib/domain/funds.ts';

  /**
   * A card's fund under way (approved mockup "Feed", 3 Dec, "Bar under the line"): the item and
   * how much is raised, Donate, and a thin bar coloured by how full it is. Once funded it says
   * it's being bought. Tapping it opens the fund's Donate sheet right where you are (the root
   * layout's DonateHost hears `sp:donate`); opened in a new tab, the link goes to the space's
   * Commons tab with the sheet open.
   */
  import '#lib/components/styles/ux/fundline.css';

  let { fund, href, space, title }: { fund: FundLine; href: string; space: string; title: string } =
    $props();

  function donate(e: MouseEvent): void {
    if (fund.stage !== 'raising' || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    window.dispatchEvent(new CustomEvent('sp:donate', { detail: { space, fund: fund.id, title } }));
  }

  const funded = $derived(fund.stage === 'buying' || fund.stage === 'check_receipt');
  const pct = $derived(
    fund.total > 0 ? Math.min(100, Math.round((fund.raised / fund.total) * 100)) : 0,
  );
</script>

<a
  class="fund-line"
  href={`${href}?tab=assets&donate=${encodeURIComponent(fund.id)}`}
  onclick={donate}
>
  <span class="fund-copy">
    {#if funded}
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12l5 5 9-10" /></svg>
      <span class="fund-name"><b>{fund.title}</b></span>
      <span class="fund-sum">· {t('funded, being bought')}</span>
    {:else}
      <svg aria-hidden="true" viewBox="0 0 24 24"
        ><path d="M7 7h10l2 3v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9z" /><path d="M9 4h6v3H9z" /><path
          d="M12 11v6M9.5 13.5h5"
        /></svg
      >
      <span class="fund-name"><b>{fund.title}</b></span>
      <span class="fund-sum"
        >· {t('{raised} of {total}', {
          raised: money(fund.raised, fund.currency),
          total: money(fund.total, fund.currency),
        })}</span
      >
      {#if fund.stage === 'raising'}<span class="fund-give">{t('Donate')}</span>{/if}
    {/if}
  </span>
  <span class="fund-rail" aria-hidden="true"
    ><i class={`fund-${funded ? 'full' : fund.band}`} style={`width:${funded ? 100 : pct}%`}
    ></i></span
  >
</a>
