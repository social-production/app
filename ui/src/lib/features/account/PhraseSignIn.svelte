<script lang="ts">
  import StepButtons from '#lib/components/overlay/StepButtons.svelte';
  import { plural, t } from '#lib/i18n/index.ts';
  import {
    cancelLogIn,
    firstInvalidWord,
    inNativeApp,
    NoAccountError,
    phraseIsValid,
    signInWithPhrase,
    splitWords,
    type AccountStep,
  } from '#lib/services/account.ts';
  import { explain } from '#lib/services/errors.ts';
  import CommunityAgreement from '#lib/components/account/CommunityAgreement.svelte';

  import { agreedOnThisDevice, rememberAgreement } from './agreement.ts';
  import ProgressSteps from './ProgressSteps.svelte';

  /** A device that hasn't accepted this wording of the agreement asks once (ADR 0133). */
  const needsAgreement = !agreedOnThisDevice();
  let agreed = $state(false);

  let text = $state('');
  let working = $state(false);
  let progress = $state<AccountStep>('connecting');
  let error = $state<string>();

  const words = $derived(splitWords(text));
  const valid = $derived(phraseIsValid(words));
  const hint = $derived.by(() => {
    const unknown = firstInvalidWord(words);
    if (unknown) return t("{word} isn't in the word list — check its spelling.", { word: unknown });
    if (words.length < 24)
      return plural(24 - words.length, '{n} more word needed.', '{n} more words needed.');
    if (words.length > 24) return t("That's {n} words; a phrase has 24.", { n: words.length });
    if (!valid)
      return t('All words are real, but they are not a valid phrase — check their order.');
    return t('Looks right.');
  });

  async function go(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    working = true;
    error = undefined;
    if (needsAgreement) rememberAgreement();
    try {
      await signInWithPhrase(words, (s) => (progress = s));
    } catch (e) {
      error =
        e instanceof NoAccountError
          ? t(
              'No account with this recovery phrase on this network. Check the words, or create a new account.',
            )
          : explain(e);
      working = false;
    }
  }
</script>

{#if working}
  <ProgressSteps
    current={progress}
    onCancel={inNativeApp() && progress === 'connecting' ? () => void cancelLogIn() : undefined}
  />
{:else}
  <form class="stack" onsubmit={go}>
    <label>
      <span class="field-label">{t('Recovery phrase')}</span>
      <textarea bind:value={text} rows="5" autocapitalize="none" spellcheck="false"></textarea>
    </label>
    <p class="helper-text">{t('{n}/24 words', { n: words.length })} · {hint}</p>
    {#if needsAgreement}
      <div class="stack" data-step="agree">
        <p class="field-label">{t('Community agreement')}</p>
        <p class="ob-note">
          {t(
            'This device hasn’t accepted the community agreement yet. Everyone here agrees to it.',
          )}
        </p>
        <CommunityAgreement />
        <label class="agree-box">
          <input type="checkbox" bind:checked={agreed} />
          <span>{t('I agree to the community agreement')}</span>
        </label>
      </div>
    {/if}
    <div data-step="log-in">
      <StepButtons submit next={t('Log in')} disabled={!valid || (needsAgreement && !agreed)} />
    </div>
    {#if error}<p class="status-note">{error}</p>{/if}
    <p class="helper-text">
      {t(
        'You can be signed in on several devices at once. This one stays signed in until you sign out.',
      )}
    </p>
  </form>
{/if}
