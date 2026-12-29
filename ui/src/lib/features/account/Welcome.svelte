<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { devicePasskeysAvailable, signInWithPasskey } from '#lib/services/account.ts';
  import { wasRemoved } from '#lib/services/devices.ts';
  import { explain } from '#lib/services/errors.ts';

  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import brandIcon from '#lib/assets/brand/app-icon-no-background-full-white.png';

  import BackButton from '#lib/components/BackButton.svelte';
  import LanguagePicker from '#lib/components/language/LanguagePicker.svelte';

  import PhraseSignIn from './PhraseSignIn.svelte';
  import SignupFlow from './SignupFlow.svelte';

  import '#lib/components/styles/onboarding.css';

  /** web's onboarding page: Sign up / Log in chips over one panel. */
  let mode = $state<'signup' | 'login'>(
    page.url.searchParams.get('mode') === 'login' ? 'login' : 'signup',
  );
  let busy = $state(false);
  let error = $state<string>();
  let passkeys = $state(false);
  const removed = wasRemoved();

  const modes = [
    {
      value: 'signup',
      label: t('Sign up'),
      description: t('New here? You get 24 words that are your account.'),
    },
    {
      value: 'login',
      label: t('Log in'),
      description: t('Type your 24 words, or use a passkey saved on this device.'),
    },
  ] as const;
  const active = $derived(modes.find((m) => m.value === mode));

  $effect(() => {
    void devicePasskeysAvailable().then((available) => (passkeys = available));
  });

  async function passkeyLogin(): Promise<void> {
    busy = true;
    error = undefined;
    try {
      await signInWithPasskey(() => {});
    } catch (e) {
      error = `${explain(e)} ${t('You can always sign in with your recovery phrase.')}`;
    } finally {
      busy = false;
    }
  }
</script>

<div class="onboarding">
  <section class="page">
    <header class="ob-head">
      <span class="ob-logo"><img alt="" src={brandIcon} /></span>
      <h1>{t('Join Social Production')}</h1>
      <p>{t('Organise useful work with the people around you.')}</p>
    </header>

    {#if removed}
      <p class="status-note" role="alert">
        {t('This device was removed from your account, so it was signed out.')}
      </p>
    {/if}
    <section class="panel">
      <div class="choice-row" role="tablist" aria-label={t('Account mode')}>
        {#each modes as option (option.value)}
          <button
            class:active={mode === option.value}
            class="toggle-chip"
            type="button"
            role="tab"
            aria-selected={mode === option.value}
            onclick={() => (mode = option.value)}>{t(option.label)}</button
          >
        {/each}
      </div>
      <p class="helper-text">{active?.description}</p>

      {#if mode === 'signup'}
        <SignupFlow />
      {:else}
        {#if passkeys}
          <div class="button-row">
            <button class="button-secondary" type="button" onclick={passkeyLogin} disabled={busy}>
              {busy ? t('Waiting for your passkey…') : t('Log in with a passkey')}
            </button>
          </div>
        {/if}
        {#if error}<p class="status-note">{error}</p>{/if}
        <!-- ADR 0145: sign in by scanning from a device that is already signed in. -->
        <div class="button-row">
          <a class="button-secondary" href={resolve('/link-device')}>
            {t('Use a device that is signed in')}
          </a>
        </div>
        <PhraseSignIn />
      {/if}
    </section>
    <!-- Owner, 2026-11-14: the way back floats at the bottom, like every other back button. -->
    <div class="ob-back"><BackButton /></div>
    <p class="keep-browsing">
      {t('Just looking?')} <a href={resolve('/')}>{t('Keep browsing without an account')}</a>
    </p>
    <!-- ADR 0114: the language can be changed before signing in. -->
    <LanguagePicker variant="link" />
  </section>
</div>
