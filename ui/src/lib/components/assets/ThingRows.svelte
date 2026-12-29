<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { thingKindLabel } from '#lib/domain/assetTable.ts';
  import { availability, type AssetItem } from '#lib/domain/assets.ts';

  import ThingPic from './ThingPic.svelte';

  /** Commons items as rows: its photo or its kind's picture, its name, who keeps it (on the
   * network's list) or how its description starts, and in words whether it is free. Tapping one
   * opens its details. */
  interface Thing extends AssetItem {
    /** On the network's list: the group that keeps it. */
    managerTitle?: string;
    /** Its holder is frozen. */
    frozen?: boolean;
  }
  interface Props {
    things: Thing[];
    onOpen: (id: string) => void;
    /** Finds a photo's address (`scopeImageUrl`). */
    photoUrl?: (hash: string) => Promise<string | null>;
  }
  let { things, onOpen, photoUrl }: Props = $props();

  const about = (a: Thing): string =>
    a.managerTitle ??
    (a.description.trim().split('\n')[0] || a.placeLabel || thingKindLabel(a.category));
</script>

<ul class="thing-list">
  {#each things as a (a.id)}
    {@const free = a.frozen ? { label: t('Frozen holding body'), tone: 'off' } : availability(a)}
    <li>
      <button
        type="button"
        class="thing-row"
        data-opens={`thing-${a.id}`}
        onclick={() => onOpen(a.id)}
      >
        <ThingPic category={a.category} photo={a.photo} load={photoUrl} />
        <span class="thing-copy">
          <b>{a.name}</b>
          <small class:thing-line={!a.managerTitle}>{about(a)}</small>
        </span>
        <span class={`thing-tag ${free.tone}`}>{free.label}</span>
        {#if !a.managerTitle}
          <svg class="thing-go flip" viewBox="0 0 24 24" aria-hidden="true"
            ><path d="m9 6 6 6-6 6" /></svg
          >
        {/if}
      </button>
    </li>
  {/each}
</ul>
