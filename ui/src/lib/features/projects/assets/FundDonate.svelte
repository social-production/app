<script lang="ts">
  import DonateSheet from '#lib/components/assets/DonateSheet.svelte';
  import type { FundItem } from '#lib/domain/assets.ts';
  import type { HoldingBody } from '#lib/domain/holding.ts';
  import { donorMe, shareDonation } from '#lib/services/donate.ts';
  import { getHoldingBody, openPayment } from '#lib/services/holding.ts';

  /** The Assets tab's Donate sheet: the fund's holding body, you, and sharing as a post. */
  let {
    fund,
    space,
    title,
    onClose,
  }: { fund: FundItem | null; space: string; title: string; onClose: () => void } = $props();

  let payee = $state<HoldingBody | null | undefined>(undefined);
  let me = $state<{ agent: string; name: string } | null>(null);

  $effect(() => {
    const holder = fund?.holder;
    payee = undefined;
    if (holder)
      getHoldingBody(holder).then(
        (b) => (payee = b),
        () => (payee = null),
      );
  });
  $effect(() => {
    void donorMe().then(
      (m) => (me = m),
      () => undefined,
    );
  });
</script>

<DonateSheet
  {fund}
  body={payee}
  space={title}
  {me}
  onOpen={openPayment}
  onShare={(text, f) => shareDonation(text, f, space)}
  {onClose}
/>
