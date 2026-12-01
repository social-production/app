<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';

  /**
   * #platform's Source code line under its description (owner, 1 Dec, mockup option B): the
   * repository devices take their updates from, like a website on a profile.
   */
  let { url }: { url: string } = $props();

  const label = $derived(url.replace(/^https?:\/\//, '').replace(/\/$/, ''));
</script>

<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- an outside site -->
<a class="platform-source" href={url} rel="noreferrer" target="_blank" title={t('Source code')}>
  <span class="platform-source-icon" aria-hidden="true"><ToolbarIcon name="code" /></span>
  <span class="platform-source-url">{label}</span>
</a>

<style>
  .platform-source {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    max-width: 100%;
    margin-top: 6px;
    color: var(--brand-strong);
    font-size: 14px;
    font-weight: 600;
    text-decoration: none;
  }

  .platform-source:hover .platform-source-url {
    text-decoration: underline;
  }

  .platform-source-icon {
    display: inline-flex;
    flex: none;
  }

  .platform-source-url {
    overflow: hidden;
    min-width: 0;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
