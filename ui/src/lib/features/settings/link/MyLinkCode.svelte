<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { explain } from '#lib/services/errors.ts';
  import { myLinkCode } from '#lib/services/linking.ts';

  import LinkCodeCard from './LinkCodeCard.svelte';

  /** This device's own code (approved mockup, 2026-12-09, flow B): another signed-in device
   * scans or types it to pair this one with its account, and this device then confirms. */
  let { me }: { me: string } = $props();

  let code = $state('');
  let since = $state(0);
  let error = $state('');

  async function fresh(): Promise<void> {
    error = '';
    code = '';
    try {
      code = await myLinkCode(me);
      since = Date.now();
    } catch (e) {
      error = explain(e);
    }
  }

  $effect(() => {
    void fresh();
  });
</script>

<p class="link-note">
  {t(
    'On your main device, open Settings › Devices › Link a device and scan this, or type the words. Then confirm the request here.',
  )}
</p>
{#if code}
  <LinkCodeCard {code} {since} onExpired={() => void fresh()} />
{:else if error}
  <p class="status-note" role="alert">{error}</p>
  <button class="button-secondary" type="button" onclick={() => void fresh()}
    >{t('Try again')}</button
  >
{:else}
  <p class="link-waiting" role="status">{t('Getting a code…')}</p>
{/if}
