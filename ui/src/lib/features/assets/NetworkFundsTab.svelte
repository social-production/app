<script lang="ts">
  import { openPayment } from '#lib/services/holding.ts';
  import { t } from '#lib/i18n/index.ts';
  import FundRows from '#lib/components/assets/FundRows.svelte';
  import DonateSheet from '#lib/components/assets/DonateSheet.svelte';
  import type { FundItem } from '#lib/domain/assets.ts';
  import type { HoldingBody } from '#lib/domain/holding.ts';
  import type { NetworkFund } from '#lib/services/networkAssets.ts';

  /**
   * The Funds tab of More › Assets: every fund under way across the network, soonest deadline
   * first, each with Donate (ADR 0139: the holding body's own payment details).
   */
  let { funds, bodies }: { funds: NetworkFund[]; bodies: HoldingBody[] } = $props();

  let donating = $state<FundItem | null>(null);
</script>

{#if funds.length}
  <FundRows {funds} onDonate={(f) => (donating = f)} />
{:else}
  <p class="assets-soft">
    {t('No funds under way. Any project can start one from its Commons tab.')}
  </p>
{/if}
<DonateSheet
  fund={donating}
  body={donating ? (bodies.find((b) => b.id === donating?.holder) ?? null) : undefined}
  onOpen={openPayment}
  onClose={() => (donating = null)}
/>
