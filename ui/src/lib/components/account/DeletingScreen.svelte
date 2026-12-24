<script lang="ts">
  import { t } from '#lib/i18n/index.ts';

  import '#lib/components/styles/ux/deleting.css';

  /** Deleting an account, over the whole app: what is done, what is going on, and what couldn't be
   * reached (docs/mockups/store-ready.html). */
  interface Props {
    step: 'profile' | 'posts' | 'left' | 'closing' | 'leaving';
    done: number;
    total: number;
    error: string;
    onAgain: () => void;
    onCloseAnyway: () => void;
  }

  let { step, done, total, error, onAgain, onCloseAnyway }: Props = $props();

  const ORDER = ['profile', 'posts', 'closing', 'leaving'] as const;
  const at = $derived(step === 'left' ? 1 : ORDER.indexOf(step));
  const rows = $derived([
    t('Emptying your profile'),
    t('Taking down your posts and comments'),
    t('Closing your account'),
    t('Signing out'),
  ]);
  const left = $derived(total - done);
</script>

<div class="deleting" role="dialog" aria-modal="true" aria-labelledby="deleting-title">
  <div class="deleting-inner">
    <h1 id="deleting-title">{t('Deleting your account')}</h1>
    <ol>
      {#each rows as row, i (row)}
        <li class:done={i < at} class:now={i === at && step !== 'left' && !error}>
          <span class="deleting-mark" aria-hidden="true">
            {#if i < at}<svg viewBox="0 0 24 24"><path d="M5 12.5 10 17.5 19 7" /></svg>{/if}
          </span>
          <span>
            {row}
            {#if i === 1 && total > 0}<small>{t('{done} of {total}', { done, total })}</small>{/if}
          </span>
        </li>
      {/each}
    </ol>
    {#if error}
      <p class="deleting-note" role="alert">{error}</p>
      <button class="button-primary" type="button" onclick={onAgain}>{t('Try again')}</button>
    {:else if step === 'left'}
      <p class="deleting-note" role="alert">
        {t(
          '{n} couldn’t be taken down: the places they are in aren’t answering now. Once your account is closed, nobody can take them down.',
          { n: left },
        )}
      </p>
      <button class="button-primary" type="button" onclick={onAgain}>{t('Try again')}</button>
      <button class="button-secondary" type="button" onclick={onCloseAnyway}
        >{t('Close my account anyway')}</button
      >
    {:else}
      <p class="deleting-hint">
        {t('Keep the app open. If it closes, it carries on when you open it again.')}
      </p>
    {/if}
  </div>
</div>
