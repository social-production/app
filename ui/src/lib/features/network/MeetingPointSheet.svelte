<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { addressTyped, meetingAddress, validPort } from '#lib/domain/helping.ts';
  import { explain } from '#lib/services/errors.ts';
  import { setHelpNetwork, testReach, type HelpState, type Reach } from '#lib/services/network.ts';

  /**
   * Become a meeting point (ADR 0094's bootstrap server, ADR 0168): first what you're agreeing
   * to, then where people reach you. Someone outside tests it before it turns on; when nobody
   * can test (every gateway is gone, which is when it's needed most) it can turn on untested.
   */
  let { help, onClose }: { help: HelpState; onClose: () => void } = $props();

  // The popup is made anew each time it opens, so what was saved is read once.
  // svelte-ignore state_referenced_locally
  const saved = help.settings;
  let step = $state<'about' | 'where'>(saved.enabled ? 'where' : 'about');
  let port = $state(String(saved.port || 8787));
  let typed = $state(addressTyped(saved.publicUrl, saved.port || 8787));
  let busy = $state<'test' | 'restart' | null>(null);
  let found = $state<Reach | null>(null);
  let error = $state<string>();

  const portNumber = $derived(Number(port));
  const address = $derived(validPort(portNumber) ? meetingAddress(typed, portNumber) : null);
  const ready = $derived(found === 'yes' || found === 'no_tester');

  async function test(): Promise<void> {
    if (!address) return;
    busy = 'test';
    error = undefined;
    found = null;
    try {
      found = await testReach(portNumber, address);
    } catch (e) {
      error = explain(e);
    } finally {
      busy = null;
    }
  }

  async function save(enabled: boolean): Promise<void> {
    busy = 'restart';
    error = undefined;
    try {
      await setHelpNetwork({
        enabled,
        port: enabled ? portNumber : saved.port,
        publicUrl: enabled && address ? address : saved.publicUrl,
      });
    } catch (e) {
      error = explain(e);
      busy = null;
    }
  }
</script>

<OverlaySheet
  open
  title={saved.enabled || step === 'about'
    ? t('Be a meeting point')
    : t('Where people can reach you')}
  rootClass="help-sheet"
  {onClose}
>
  {#if saved.enabled}
    <p>
      {help.running
        ? t('This computer is a meeting point at {address}.', { address: saved.publicUrl })
        : t('This computer should be a meeting point at {address}, but it isn’t working.', {
            address: saved.publicUrl,
          })}
    </p>
    <p>{t('To change the address, turn it off first, then set it up again.')}</p>
  {:else if step === 'about'}
    <p>
      {t(
        'When someone new installs the app, it asks a meeting point where everyone is. The more there are, the harder the network is to switch off.',
      )}
    </p>
    <b>{t('You’ll need')}</b>
    <ol class="help-steps">
      <li><span>{t('A computer that stays on and online')}</span></li>
      <li>
        <span
          >{t(
            'To change one setting on your internet router, called “port forwarding”. Your router’s guide shows how.',
          )}</span
        >
      </li>
    </ol>
    <p class="help-note">
      {t(
        'People who connect can see your home internet address. If you’d rather keep that private, don’t turn this on.',
      )}
    </p>
  {:else}
    <label class="help-field">
      <b>{t('Your internet address')}</b>
      <input
        bind:value={typed}
        oninput={() => (found = null)}
        spellcheck="false"
        autocapitalize="off"
        inputmode="url"
      />
      <small>{t('Your router’s page shows this, often as “WAN” or “public IP”.')}</small>
    </label>
    <label class="help-field">
      <b>{t('Port number')}</b>
      <input bind:value={port} oninput={() => (found = null)} inputmode="numeric" />
      <small>{t('Use the same number on your router. Most people can leave this.')}</small>
    </label>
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
  {/if}
  {#if error}<p class="help-note" role="alert">{error}</p>{/if}

  {#snippet footer()}
    <div class="sheet-actions">
      {#if saved.enabled}
        <button
          class="sheet-submit"
          type="button"
          disabled={!!busy}
          onclick={() => void save(false)}
          >{busy ? t('Restarting…') : t('Turn off and restart')}</button
        >
      {:else if step === 'about'}
        <button class="sheet-submit" type="button" onclick={() => (step = 'where')}
          >{t('Continue')}</button
        >
      {:else if ready}
        {#if found === 'no_tester'}
          <button
            class="sheet-secondary"
            type="button"
            disabled={!!busy}
            onclick={() => void test()}>{busy === 'test' ? t('Testing…') : t('Test again')}</button
          >
        {/if}
        <button class="sheet-submit" type="button" disabled={!!busy} onclick={() => void save(true)}
          >{busy === 'restart' ? t('Restarting…') : t('Turn on and restart')}</button
        >
      {:else}
        <button
          class="sheet-submit"
          type="button"
          disabled={!address || !!busy}
          onclick={() => void test()}
          >{busy ? t('Testing…') : found ? t('Test again') : t('Test')}</button
        >
      {/if}
    </div>
  {/snippet}
</OverlaySheet>
