<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ReachResult from '#lib/components/network/ReachResult.svelte';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import StepButtons from '#lib/components/overlay/StepButtons.svelte';
  import { addressTyped, hostOf, meetingAddress, validPort } from '#lib/domain/helping.ts';
  import { explain } from '#lib/services/errors.ts';
  import { testReach, type Reach } from '#lib/services/network.ts';
  import { setCallRelay, type CallRelayState } from '#lib/services/pushRelays.ts';

  /**
   * Pass calls on (approved drawing docs/mockups/members-relays.png, ADR 0209), once members said
   * yes: what you're agreeing to, then where phones reach you, tested as for a meeting point. It
   * turns on and off without a restart.
   */
  interface Props {
    relay: CallRelayState;
    onClose: () => void;
    onChanged: () => void;
  }

  let { relay, onClose, onChanged }: Props = $props();

  // The popup is made anew each time it opens, so what was saved is read once.
  // svelte-ignore state_referenced_locally
  const saved = relay;
  let step = $state<'about' | 'where'>('about');
  let port = $state(String(saved.port));
  let typed = $state(addressTyped(saved.publicUrl, saved.port));
  let busy = $state<'test' | 'save' | null>(null);
  let found = $state<Reach | null>(null);
  let error = $state<string>();

  const portNumber = $derived(Number(port));
  const address = $derived(validPort(portNumber) ? meetingAddress(typed, portNumber) : null);
  const ready = $derived(found === 'yes' || found === 'no_tester');

  async function doing(what: 'test' | 'save', run: () => Promise<void>): Promise<void> {
    busy = what;
    error = undefined;
    try {
      await run();
    } catch (e) {
      error = explain(e);
    } finally {
      busy = null;
    }
  }

  const test = () =>
    doing('test', async () => {
      found = null;
      if (address) found = await testReach(portNumber, address);
    });
  const save = (enabled: boolean) =>
    doing('save', async () => {
      await setCallRelay(enabled, portNumber, address ?? saved.publicUrl);
      onChanged();
    });
</script>

<OverlaySheet
  open
  title={saved.enabled || step === 'about' ? t('Pass calls on') : t('Where people can reach you')}
  rootClass="help-sheet"
  {onClose}
>
  {#if saved.enabled}
    <p>
      {saved.running
        ? t('This computer passes calls on at {address}.', { address: hostOf(saved.publicUrl) })
        : t('This computer should pass calls on at {address}, but it isn’t working.', {
            address: hostOf(saved.publicUrl),
          })}
    </p>
    <p>{t('To change the address, turn it off first, then set it up again.')}</p>
  {:else if step === 'about'}
    <p>
      {t(
        'Two phones try to reach each other directly first. When they can’t, the sound goes through a computer like yours.',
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
      <li><span>{t('Data: about 100 MB for each hour of a call')}</span></li>
    </ol>
    <p class="help-note">
      {t(
        'Everyone on the network can see your home internet address, and that you pass calls on. If you’d rather keep that private, don’t turn this on.',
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
    <ReachResult {found} {port} />
  {/if}
  {#if error}<p class="help-note" role="alert">{error}</p>{/if}

  {#snippet footer()}
    {#if saved.enabled}
      <StepButtons next={t('Turn off')} disabled={!!busy} onNext={() => void save(false)} />
    {:else if step === 'about'}
      <StepButtons next={t('Next')} onNext={() => (step = 'where')} />
    {:else if ready}
      <StepButtons
        next={t('Turn on')}
        disabled={!!busy}
        onNext={() => void save(true)}
        back={found === 'no_tester'
          ? busy === 'test'
            ? t('Testing…')
            : t('Test again')
          : t('Back')}
        backDisabled={!!busy}
        onBack={() => (found === 'no_tester' ? void test() : (step = 'about'))}
      />
    {:else}
      <StepButtons
        next={busy ? t('Testing…') : found ? t('Test again') : t('Test')}
        disabled={!address || !!busy}
        onNext={() => void test()}
        backDisabled={!!busy}
        onBack={() => (step = 'about')}
      />
    {/if}
  {/snippet}
</OverlaySheet>
