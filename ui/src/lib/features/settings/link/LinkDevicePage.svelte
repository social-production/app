<script lang="ts">
  import BackButton from '#lib/components/BackButton.svelte';
  import { t } from '#lib/i18n/index.ts';
  import { connection } from '#lib/stores/connection.svelte.ts';

  import { page } from '$app/state';

  import LinkApprove from './LinkApprove.svelte';
  import LinkWaiting from './LinkWaiting.svelte';

  import '#lib/components/styles/ux/linkdevice.css';

  /**
   * `/link-device` (ADR 0145, approved mockup 2026-12-09). Signed out, this device shows a
   * code to be linked; signed in, it scans or takes a code (a QR opened by the phone's own
   * camera lands here with `?code=`) and confirms, or shows its own code (`?mine=1`).
   */
  const status = $derived(connection.current.status);
  const me = $derived(connection.current.status === 'connected' ? connection.current.agent : '');
  const code = $derived(page.url.searchParams.get('code'));
</script>

<div class="link-device">
  {#if status === 'connected'}
    {#key code}
      <LinkApprove {me} initial={code} showMine={page.url.searchParams.has('mine')} />
    {/key}
  {:else if status === 'signed-out'}
    {#if code}
      <p class="link-note">
        {t(
          'This code is for a device that is already signed in. Open it there, or sign in here with a code of your own:',
        )}
      </p>
    {/if}
    <LinkWaiting />
  {:else}
    <p class="link-waiting" role="status">{t('Connecting…')}</p>
  {/if}
  <div class="ob-back"><BackButton /></div>
</div>
