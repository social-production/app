<script lang="ts">
  import { t } from '#lib/i18n/index.ts';

  /** What somebody outside found when they tried to reach this computer (ADR 0168), before it
   * becomes a meeting point or passes calls on. */
  interface Props {
    /** As `testReach` says; null before a test. */
    found: 'yes' | 'no' | 'port_busy' | 'no_tester' | null;
    port: string;
  }

  let { found, port }: Props = $props();
</script>

<div role="status">
  {#if found === 'yes'}
    <p class="help-ok">{t('Others can reach this computer.')}</p>
  {:else if found === 'no'}
    <p class="help-note">
      <b>{t('Others can’t reach this computer yet.')}</b>
      {t('Check that port {port} on your router points to this computer, then try again.', {
        port,
      })}
    </p>
  {:else if found === 'port_busy'}
    <p class="help-note">
      <b>{t('Another program on this computer uses port {port}.', { port })}</b>
      {t('Choose another number here and on your router, then try again.')}
    </p>
  {:else if found === 'no_tester'}
    <p class="help-note">
      <b>{t('Nobody could test it right now.')}</b>
      {t('Try again later, or turn it on without a test.')}
    </p>
  {/if}
</div>
