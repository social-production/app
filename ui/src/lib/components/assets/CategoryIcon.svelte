<script lang="ts">
  import { kindOfThing, type ThingKind } from '#lib/domain/assetTable.ts';

  /** One picture per kind of commons item, so a list is quick to scan (drawing "Links and
   * commons, tidied", owner 23 Dec 2026). */
  let { category }: { category: string | null | undefined } = $props();

  /** Two arrows, for a loan whose kind isn't known here (the keeper has the inventory). */
  const LOAN = 'M4 9h14l-3-3M20 15H6l3 3';

  const PATHS: Record<ThingKind, string> = {
    tools: 'M14.7 6.3a4 4 0 0 0-5.2 5.2L4 17l3 3 5.5-5.5a4 4 0 0 0 5.2-5.2l-2.5 2.5-2.5-.5-.5-2.5Z',
    materials: 'M4 8l8-4 8 4v8l-8 4-8-4ZM4 8l8 4 8-4M12 12v8',
    space: 'M4 11l8-7 8 7v9H4ZM10 20v-6h4v6',
  };
</script>

<span class="thing-icon" aria-hidden="true"
  ><svg viewBox="0 0 24 24"><path d={category ? PATHS[kindOfThing(category)] : LOAN} /></svg></span
>
