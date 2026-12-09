<script lang="ts">
  import { deviceName } from '#lib/domain/linkCode.ts';
  import { t } from '#lib/i18n/index.ts';
  import { explain } from '#lib/services/errors.ts';
  import { collectLink, waitForLink, type LinkWait } from '#lib/services/linking.ts';

  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';

  import LinkCodeCard from './LinkCodeCard.svelte';

  /**
   * A signed-out browser asks to be linked (approved mockup, 2026-12-09, flow A): it shows a
   * QR code and three words, and signs in once a signed-in device scans or types them and
   * confirms.
   */
  let wait = $state<LinkWait | null>(null);
  let since = $state(0);
  let expired = $state(false);
  let error = $state('');

  async function start(): Promise<void> {
    expired = false;
    error = '';
    wait = null;
    try {
      wait = await waitForLink(deviceName(navigator.userAgent));
      since = Date.now();
    } catch (e) {
      error = explain(e);
    }
  }

  $effect(() => {
    void start();
  });

  // Ask every two seconds whether the other device confirmed.
  $effect(() => {
    const current = wait;
    if (!current || expired) return;
    let stopped = false;
    const timer = setInterval(() => {
      void collectLink(current).then(
        (done) => {
          if (done && !stopped) void goto(resolve('/'));
        },
        () => {},
      );
    }, 2000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  });
</script>

<section class="link-panel">
  <h2>{t('Link with a signed-in device')}</h2>
  <ol class="link-steps">
    <li>{t('On your phone or computer that is signed in, open Settings › Devices.')}</li>
    <li>{t('Tap Link a device, then scan this code or type the three words.')}</li>
    <li>{t('Confirm there, and this device signs in.')}</li>
  </ol>
  {#if wait && !expired}
    <LinkCodeCard code={wait.code} {since} onExpired={() => (expired = true)} />
    <p class="link-waiting" role="status">{t('Waiting for your other device…')}</p>
  {:else if expired}
    <p class="link-waiting">{t('That code expired.')}</p>
    <button class="button-primary" type="button" onclick={() => void start()}>
      {t('Show a new code')}
    </button>
  {:else if error}
    <p class="status-note" role="alert">{error}</p>
    <button class="button-secondary" type="button" onclick={() => void start()}>
      {t('Try again')}
    </button>
  {:else}
    <p class="link-waiting" role="status">{t('Getting a code…')}</p>
  {/if}
</section>
