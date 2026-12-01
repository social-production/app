<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';

  import { repositorySource } from './repositorySource.ts';

  /** A software space's site on its card (owner, 1 Dec, mockup option C): its repository, as a
   * soft row that opens it. Shows nothing until the space has one. */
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

  const label = $derived((url ?? '').replace(/^https?:\/\//, '').replace(/\/$/, ''));
</script>

{#if url}
  <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- an outside site -->
  <a class="repository-row" href={url} rel="noreferrer" target="_blank">
    <span class="repository-icon" aria-hidden="true"><ToolbarIcon name="code" /></span>
    <span class="repository-url">{label}</span>
    <small>{t('Source code')}</small>
  </a>
{/if}

<style>
  .repository-row {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 40px;
    margin: 2px 0 6px;
    padding: 8px 12px;
    border-radius: 12px;
    background: color-mix(in srgb, var(--text-main) 5%, transparent);
    color: var(--text-main);
    font-size: 14px;
    font-weight: 500;
    text-decoration: none;
  }

  .repository-icon {
    display: inline-flex;
    flex: none;
    color: var(--text-soft);
  }

  .repository-url {
    overflow: hidden;
    min-width: 0;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .repository-row small {
    flex: none;
    margin-left: auto;
    color: var(--text-soft);
    font-size: 12px;
    font-weight: 500;
  }
</style>
