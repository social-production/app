<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';

  import { repositorySource } from './repositorySource.ts';

  /** A software space's site on its card (owner, 1 Dec, mockup option C): its repository, as a
   * plain icon line under the place (feed card facts option B, owner 2026-12-02) that opens it. Shows nothing until the space has one. */
  let { id }: { id: string } = $props();

  const source = repositorySource();
  let url = $state<string | null>(null);

  $effect(() => {
    url = null;
    void source?.of(id).then(
      (found) => (url = found),
      () => (url = null),
    );
  });

  // "owner/repo" for GitHub-style hosts, else the link without its scheme.
  const label = $derived(
    (url ?? '')
      .replace(/^https?:\/\/(www\.)?(github\.com|gitlab\.com|codeberg\.org)\//, '')
      .replace(/^https?:\/\//, '')
      .replace(/\/$/, ''),
  );
</script>

{#if url}
  <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- an outside site -->
  <a class="repository-row" href={url} rel="noreferrer" target="_blank" title={t('Source code')}>
    <span class="repository-icon" aria-hidden="true"><ToolbarIcon name="code" /></span>
    <span class="repository-url">{label}</span>
  </a>
{/if}

<style>
  .repository-row {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 32px;
    color: var(--text-soft);
    font-size: 14.5px;
    text-decoration: none;
  }

  .repository-row:hover {
    color: var(--text-main);
  }

  .repository-icon {
    display: inline-flex;
    flex: none;
  }

  .repository-url {
    overflow: hidden;
    min-width: 0;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
