<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import PhraseGrid from '#lib/components/PhraseGrid.svelte';
  import { USERNAME_MAX, usernameProblem } from '#lib/domain/handle.ts';
  import {
    confirmationPositions,
    createAccount,
    newPhrase,
    type AccountStep,
  } from '#lib/services/account.ts';
  import { explain } from '#lib/services/errors.ts';
  import CommunityAgreement from '#lib/components/account/CommunityAgreement.svelte';

  import { rememberAgreement } from './agreement.ts';
  import ProgressSteps from './ProgressSteps.svelte';

  const words = newPhrase();
  const positions = confirmationPositions();

  let step = $state<'name' | 'phrase' | 'confirm' | 'agree' | 'working'>('name');
  let agreed = $state(false);
  let name = $state('');
  const problem = $derived(usernameProblem(name));
  let answers = $state(['', '', '']);
  let progress = $state<AccountStep>('checking');
  let error = $state<string>();
  let copied = $state(false);

  /** The 24 words on the clipboard, in order, for pasting into a document or password manager. */
  async function copyWords(): Promise<void> {
    try {
      await navigator.clipboard.writeText(words.join(' '));
      copied = true;
    } catch {
      copied = false;
    }
  }

  const confirmed = $derived(
    positions.every((p, i) => answers[i]?.trim().toLowerCase() === words[p]),
  );

  /** Below the agreement, off a phone's screen: a failed sign-up looked as if nothing happened. */
  function intoView(note: HTMLElement): void {
    note.scrollIntoView({ block: 'center' });
  }

  async function finish(): Promise<void> {
    rememberAgreement();
    step = 'working';
    error = undefined;
    try {
      await createAccount(name.trim(), words, (s) => (progress = s));
    } catch (e) {
      error = explain(e);
      step = 'agree';
    }
  }
</script>

{#if step !== 'working'}
  <div class="ob-steps" aria-hidden="true">
    <i class:on={true}></i><i class:on={step !== 'name'}></i><i
      class:on={step === 'confirm' || step === 'agree'}
    ></i><i class:on={step === 'agree'}></i>
  </div>
{/if}
{#if step === 'name'}
  <form class="stack" data-step="name" onsubmit={(e) => (e.preventDefault(), (step = 'phrase'))}>
    <label>
      <span class="field-label">{t('Username')}</span>
      <input
        bind:value={name}
        maxlength={USERNAME_MAX}
        autocomplete="username"
        autocapitalize="none"
      />
    </label>
    <!-- One reserved line (as on web), so typing doesn't push the button down. -->
    <div class="handle-line">
      {#if problem && name.trim().length >= 3}<p class="field-problem" role="alert">
          {problem}
        </p>{/if}
    </div>
    <p class="ob-note">
      {t('Next you get 24 words. They are your account; keep them somewhere safe.')}
    </p>
    <div class="button-row">
      <button class="button-primary" disabled={!!problem} type="submit">{t('Next')}</button>
    </div>
  </form>
{:else if step === 'phrase'}
  <div class="stack" data-step="phrase">
    <p class="field-label">{t('Your recovery phrase')}</p>
    <p class="ob-phrase-note">
      {t('These 24 words')} <strong>{t('are')}</strong>
      {t(
        'your account. Write them down and keep them safe: anyone with them can act as you, and without them a lost device means a lost account.',
      )}
    </p>
    <PhraseGrid {words} />
    <div class="button-row">
      <button class="button-secondary copy-words" type="button" onclick={() => void copyWords()}>
        {copied ? t('Copied all 24 words') : t('Copy all 24 words')}
      </button>
    </div>
    <div class="button-row">
      <button class="button-primary" type="button" onclick={() => (step = 'confirm')}
        >{t("I've written them down")}</button
      >
    </div>
  </div>
{:else if step === 'confirm'}
  <form class="stack" data-step="confirm" onsubmit={(e) => (e.preventDefault(), (step = 'agree'))}>
    <p class="field-label">{t('Check your phrase')}</p>
    {#each positions as position, i (position)}
      <label>
        <span class="field-label">{t('Word #{n}', { n: position + 1 })}</span>
        <input
          bind:value={answers[i]}
          autocapitalize="none"
          autocomplete="off"
          spellcheck="false"
        />
      </label>
    {/each}
    <div class="button-row">
      <button class="button-secondary" type="button" onclick={() => (step = 'phrase')}
        >{t('Show the words again')}</button
      >
    </div>
    <div class="button-row">
      <button class="button-primary" disabled={!confirmed} type="submit">{t('Next')}</button>
    </div>
  </form>
{:else if step === 'agree'}
  <form class="stack" data-step="agree" onsubmit={(e) => (e.preventDefault(), void finish())}>
    <p class="field-label">{t('Before you join')}</p>
    <p class="ob-note">
      {t(
        'Social Production is run by the people in it. These are the few things everyone agrees to.',
      )}
    </p>
    <CommunityAgreement />
    <label class="agree-box">
      <input type="checkbox" bind:checked={agreed} />
      <span>{t('I agree to the community agreement')}</span>
    </label>
    {#if error}<p class="status-note" role="alert" {@attach intoView}>{error}</p>{/if}
    <div class="button-row">
      <button class="button-primary" disabled={!agreed} type="submit">{t('Create account')}</button>
    </div>
  </form>
{:else}
  <ProgressSteps current={progress} />
{/if}
