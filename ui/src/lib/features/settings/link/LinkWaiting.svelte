<script lang="ts">
  import { ownName } from '#lib/domain/devices.ts';
  import { t } from '#lib/i18n/index.ts';
  import { thisKind } from '#lib/services/devices.ts';
  import { explain } from '#lib/services/errors.ts';
  import { collectLink, waitForLink, type LinkWait } from '#lib/services/linking.ts';

  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';

  import LinkCodeCard from './LinkCodeCard.svelte';

  /**
   * A signed-out browser or app asks to be added (approved mockup, 2026-12-09, flow A): it shows a
   * QR code and three words, and signs in once a signed-in device scans or types them and
   * confirms.
   */
  let wait = $state.raw<LinkWait | null>(null);
  let since = $state(0);
  let expired = $state(false);
  let error = $state('');

  async function start(): Promise<void> {
    expired = false;
    error = '';
    wait = null;
    try {
      wait = await waitForLink(ownName(thisKind(), navigator.userAgent));
      since = Date.now();
    } catch (e) {
      error = explain(e);
    }
  }

  $effect(() => {
    void start();
  });

  // Ask every two seconds whether the other device confirmed, one question at a time: the
  // answer that signs in takes a while, and a second question then would find the code spent.
  $effect(() => {
    const current = wait;
    if (!current || expired) return;
    let stopped = false;
    const ask = async (): Promise<void> => {
      while (!stopped) {
        await new Promise((done) => setTimeout(done, 2000));
        if (stopped) return;
        try {
          if (await collectLink(current)) {
            void goto(resolve('/'));
            return;
          }
        } catch (e) {
          if (stopped) return;
          wait = null;
          error = explain(e);
          return;
        }
      }
    };
    void ask();
    return () => {
      stopped = true;
    };
  });
</script>

<section class="link-panel">
  <h2>{t('Add this device to your account')}</h2>
  <ol class="link-steps">
    <li>{t('On your phone or computer that is signed in, open Settings › Devices.')}</li>
    <li>{t('Tap Add a device, then scan this code or type the three words.')}</li>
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
