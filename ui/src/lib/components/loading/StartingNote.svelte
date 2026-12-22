<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import '#lib/components/styles/ux/loading.css';

  /** Above a skeleton: why it is taking minutes, when the server has just restarted
   * (`on` is the `indexWait` store's). */
  let { on }: { on: boolean } = $props();
</script>

{#if on}
  <p class="starting-note" role="status">
    <b>{t('Still loading')}</b>
    {t('The server has just restarted. This can take about five minutes.')}
  </p>
{/if}
