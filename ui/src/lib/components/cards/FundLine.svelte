<script lang="ts">
  import type { FundLine } from '#lib/domain/funds.ts';

  import FundRow from './FundRow.svelte';

  /** A feed card's fund under way: the shared fund row in its own soft box. */
  let { fund, href, space, title }: { fund: FundLine; href: string; space: string; title: string } =
    $props();
</script>

<div class="detail-facts fund-box"><FundRow {fund} {href} {space} {title} /></div>
