<script lang="ts">
  import { resolve } from '$app/paths';
  import FundRow from '#lib/components/cards/FundRow.svelte';
  import type { FundItem } from '#lib/domain/assets.ts';

  /**
   * A project's or event's fund on its Details tab (owner, 19 Dec): the shared fund row among the
   * facts, for the fund under way that ends first. Read with the rest of the page
   * (detailReads.ts), so they show together.
   */
  let { fund, project, title }: { fund: FundItem | null; project: string; title: string } =
    $props();
</script>

{#if fund}
  <FundRow {fund} href={resolve('/projects/[id]', { id: project })} space={project} {title} />
{/if}
