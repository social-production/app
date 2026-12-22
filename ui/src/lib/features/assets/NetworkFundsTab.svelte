<script lang="ts">
  import { donorMe, shareDonation } from '#lib/services/donate.ts';
  import { openPayment } from '#lib/services/holding.ts';
  import { t } from '#lib/i18n/index.ts';
  import CommonsHowSheet from '#lib/components/assets/CommonsHowSheet.svelte';
  import EmptyState from '#lib/components/empty/EmptyState.svelte';
  import FundRows from '#lib/components/assets/FundRows.svelte';
  import DonateSheet from '#lib/components/assets/DonateSheet.svelte';
  import type { HoldingBody } from '#lib/domain/holding.ts';
  import type { NetworkFund } from '#lib/services/networkAssets.ts';

  /**
   * The Funds tab of More › Assets: every fund under way across the network, soonest deadline
   * first, each with Donate (ADR 0139: the holding body's own payment details).
   */
  let { funds, bodies }: { funds: NetworkFund[]; bodies: HoldingBody[] } = $props();

  let how = $state(false);
  let donating = $state<NetworkFund | null>(null);
  let me = $state<{ agent: string; name: string } | null>(null);
  $effect(
    () =>
      void donorMe().then(
        (m) => (me = m),
        () => undefined,
      ),
  );
</script>

{#if funds.length}
  <FundRows {funds} onDonate={(f) => (donating = funds.find((x) => x.id === f.id) ?? null)} />
{:else}
  <EmptyState
    icon="heart"
    title={t('No one is raising money yet')}
    text={t(
      'A project can raise money for something everyone will share, like a trailer or a workshop. An approved holding body keeps it safe.',
    )}
  >
    <button class="empty-action primary" type="button" onclick={() => (how = true)}
      >{t('How funds work')}</button
    >
  </EmptyState>
{/if}
<DonateSheet
  fund={donating}
  body={donating ? (bodies.find((b) => b.id === donating?.holder) ?? null) : undefined}
  space={donating?.managerTitle ?? ''}
  {me}
  onOpen={openPayment}
  onShare={(text, f) => shareDonation(text, f, donating?.manager ?? '')}
  onClose={() => (donating = null)}
/>
{#if how}<CommonsHowSheet about="funds" onClose={() => (how = false)} />{/if}
