<script lang="ts">
  import { resolve } from '$app/paths';
  import { t } from '#lib/i18n/index.ts';

  import '#lib/components/styles/ux/donatedone.css';

  /**
   * The Donate sheet's last steps (owner, 23 Dec 2026): `thanks` once you say you paid, `share`
   * to write the post (with or without a donation; nothing is posted before Post), and `shared`
   * to say it is up. The sheet's footer moves between them.
   */
  interface Props {
    step: 'thanks' | 'share' | 'shared';
    amount: string;
    body: string;
    post: string;
    /** The post just made. */
    made: string;
  }
  let { step, amount, body, post = $bindable(), made }: Props = $props();
</script>

{#if step === 'share'}
  <p class="donate-pay-head">{t('Share this fund')}</p>
  <textarea class="donate-post" aria-label={t('Your post')} rows="4" bind:value={post}></textarea>
  <p class="donate-soft donate-pay-note">
    {t('The fund goes under your words, with its bar and a Donate button.')}
  </p>
{:else}
  <div class="donate-done" role="status">
    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
    {#if step === 'thanks'}
      <b>{t('Thank you!')}</b>
      <span>{t('Your {amount} shows on the bar once {body} confirms it.', { amount, body })}</span>
    {:else}
      <b>{t('Your post is up')}</b>
      <span>{t('People can donate straight from it.')}</span>
      {#if made}<a href={resolve('/posts/[id]', { id: made })}>{t('See your post')}</a>{/if}
    {/if}
  </div>
{/if}
