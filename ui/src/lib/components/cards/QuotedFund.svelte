<script lang="ts">
  import type { FundLine } from '#lib/domain/funds.ts';

  import FundRow from './FundRow.svelte';
  import QuotedCard from './QuotedCard.svelte';
  import { quoteSource } from './quoteSource.ts';

  /**
   * A fund shared in a post (owner, 23 Dec 2026: it showed the project that holds it, "not the
   * donation progress bar"), as it stands now. If it can't be read, the project's card shows.
   */
  let { id, href, fund: fundId }: { id: string; href: string; fund: string } = $props();

  const source = quoteSource();
  let fund = $state<FundLine | null>();
  let title = $state('');

  $effect(() => {
    const [at, wanted] = [id, fundId];
    source?.fund?.(at, wanted).then(
      (f) => (fund = f),
      () => (fund = null),
    );
    void source?.summary(at).then(
      (s) => (title = s?.title ?? ''),
      () => undefined,
    );
  });
</script>

{#if fund === null}
  <QuotedCard {id} {href} />
{:else}
  <div class="detail-facts fund-box"><FundRow {fund} {href} space={id} {title} /></div>
{/if}
