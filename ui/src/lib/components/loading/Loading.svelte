<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import brandIcon from '#lib/assets/brand/app-icon-no-background-full-white.png';

  import { pageHold } from './pageHold.ts';

  import '#lib/components/styles/ux/loading.css';

  /**
   * The app's logo pulsing over three dots (drawing A, owner, 28 Dec 2026): a page or a tab that
   * is loading (`page`), or a small part of one that is already on screen, such as a sheet or
   * the next posts. While a page opens, a part that shows this keeps it closed (ADR 0205).
   */
  let { page = false, note = false }: { page?: boolean; note?: boolean } = $props();

  const hold = pageHold();
  $effect(() => (page ? undefined : hold()));
</script>

<div class="loading-mark" class:page role="status" aria-label={t('Loading')}>
  {#if page}<span class="loading-tile" aria-hidden="true"
      ><i style={`--logo: url("${brandIcon}")`}></i></span
    >{/if}
  <span class="loading-dots" aria-hidden="true"><i></i><i></i><i></i></span>
  {#if note}
    <p class="starting-note">
      <b>{t('Still loading')}</b>
      {t('The server has just restarted. This can take about five minutes.')}
    </p>
  {/if}
</div>
