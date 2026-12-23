<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { thingKindLabel } from '#lib/domain/assetTable.ts';
  import { availability, type AssetItem } from '#lib/domain/assets.ts';

  import CategoryIcon from './CategoryIcon.svelte';

  /** Commons items as rows: a picture for its kind, its name, who keeps it, and in words whether
   * it is free. Tapping one opens its details. */
  interface Thing extends AssetItem {
    /** On the network's list: the group that keeps it. */
    managerTitle?: string;
    /** Its holder is frozen. */
    frozen?: boolean;
  }
  let { things, onOpen }: { things: Thing[]; onOpen: (id: string) => void } = $props();
</script>

<ul class="thing-list">
  {#each things as a (a.id)}
    {@const free = a.frozen ? { label: t('Frozen holder'), tone: 'off' } : availability(a)}
    <li>
      <button type="button" class="thing-row" onclick={() => onOpen(a.id)}>
        <CategoryIcon category={a.category} />
        <span class="thing-copy">
          <b>{a.name}</b>
          <small>{a.managerTitle ?? (a.placeLabel || thingKindLabel(a.category))}</small>
        </span>
        <span class={`thing-tag ${free.tone}`}>{free.label}</span>
      </button>
    </li>
  {/each}
</ul>
