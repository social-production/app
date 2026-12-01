<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import SpaceCard from '#lib/components/cards/SpaceCard.svelte';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import type { ProjectCard, Stance } from '#lib/domain/projects.ts';
  import { foundNetworkSoftware, networkSoftware } from '#lib/services/networkSoftware.ts';
  import { loadSoftware } from '#lib/services/software.ts';

  /**
   * #platform's Source code link and its pinned Network software service (ADR 0126): the
   * repository devices take their updates from, which a vote on that service can move.
   */
  interface Props {
    /** The pinned card's id, so the feed below doesn't list it twice. */
    onPinned: (id: string) => void;
    onSignal: (card: ProjectCard, next: Stance | null) => Promise<void>;
  }

  let { onPinned, onSignal }: Props = $props();

  let card = $state<ProjectCard | null>(null);
  let repository = $state('');

  $effect(() => {
    void (async () => {
      const found = await networkSoftware().catch(() => null);
      if (!found) {
        // A founder's app founds it; the index lists it within a minute or so.
        void foundNetworkSoftware().catch(() => null);
        return;
      }
      card = found;
      onPinned(found.id);
      repository = (await loadSoftware(found.id).catch(() => null))?.repositoryUrl ?? '';
    })();
  });

  const label = $derived(repository.replace(/^https?:\/\//, '').replace(/\/$/, ''));
</script>

{#if repository}
  <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- an outside site -->
  <a class="platform-source" href={repository} rel="noreferrer" target="_blank">
    <span class="platform-source-icon" aria-hidden="true"><ToolbarIcon name="code" /></span>
    <span class="platform-source-copy">
      <small>{t('Source code · updates come from here')}</small>
      <strong>{label}</strong>
    </span>
    <span class="platform-source-out" aria-hidden="true"><ToolbarIcon name="external" /></span>
  </a>
{/if}
{#if card}
  {@const pinned = card}
  <p class="platform-pinned">{t('Pinned')}</p>
  <SpaceCard card={pinned} onSignal={(next) => onSignal(pinned, next)} />
{/if}

<style>
  .platform-source {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 4px 16px 12px;
    padding: 12px 14px;
    border: 1px solid var(--panel-border);
    border-radius: 16px;
    color: var(--text-main);
    text-decoration: none;
  }

  .platform-source-icon {
    display: grid;
    place-items: center;
    flex: none;
    width: 38px;
    height: 38px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--text-main) 7%, transparent);
  }

  .platform-source-copy {
    display: grid;
    flex: 1;
    min-width: 0;
  }

  .platform-source-copy small {
    color: var(--text-soft);
    font-size: 13px;
  }

  .platform-source-copy strong {
    overflow: hidden;
    font-size: 15px;
    font-weight: 500;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .platform-source-out {
    flex: none;
    color: var(--text-soft);
  }

  .platform-pinned {
    margin: 4px 16px -4px;
    color: var(--text-soft);
    font-size: 13px;
    font-weight: 500;
  }
</style>
