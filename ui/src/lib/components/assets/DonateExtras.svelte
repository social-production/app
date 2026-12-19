<script lang="ts">
  import { t } from '#lib/i18n/index.ts';

  /**
   * The Donate sheet's two choices (approved mockup "Donate"): show your username or give as
   * "a private donor", and share the gift as a post with your own words.
   */
  interface Props {
    named: boolean;
    share: boolean;
    post: string;
    /** Signed in: there is a username to show. */
    canName: boolean;
    canShare: boolean;
    /** The holding body's name, for the private-donor note. */
    body: string;
  }

  let {
    named = $bindable(),
    share = $bindable(),
    post = $bindable(),
    canName,
    canShare,
    body,
  }: Props = $props();
</script>

{#if canName}
  <label class="donate-opt">
    <input type="checkbox" role="switch" class="donate-switch" bind:checked={named} />
    <span
      >{t('Show my username')}<small
        >{t('Off: you’re listed as “a private donor”. Only {body} can see it’s you, for refunds.', {
          body,
        })}</small
      ></span
    >
  </label>
{/if}
{#if canName && canShare}
  <label class="donate-opt">
    <input type="checkbox" role="switch" class="donate-switch" bind:checked={share} />
    <span
      >{t('Share it as a post')}<small
        >{t('Your followers see the fund, so they can give too.')}</small
      ></span
    >
  </label>
  {#if share}
    <textarea class="donate-post" aria-label={t('Your post')} rows="3" bind:value={post}></textarea>
  {/if}
{/if}
