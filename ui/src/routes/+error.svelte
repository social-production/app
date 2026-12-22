<script lang="ts">
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import EmptyState from '#lib/components/empty/EmptyState.svelte';
  import { t } from '#lib/i18n/index.ts';

  // A link to nowhere, or a page that failed to open: said in the reader's own language.
  const missing = $derived(page.status === 404);
</script>

<EmptyState
  icon="search"
  title={missing ? t("This page isn't available") : t('This page could not open')}
  text={missing
    ? t('It may be private, or it may have been removed.')
    : t('Check your connection, then reload the page.')}
>
  <a class="empty-action primary" href={resolve('/')}>{t('Go home')}</a>
</EmptyState>
