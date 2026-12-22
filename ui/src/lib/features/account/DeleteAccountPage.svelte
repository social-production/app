<script lang="ts">
  import { resolve } from '$app/paths';

  import LeaveSummary from '#lib/components/account/LeaveSummary.svelte';
  import { t } from '#lib/i18n/index.ts';

  import '#lib/components/styles/ux/deleteaccount.css';

  /** The public "how to delete your account" page both app stores ask for (ADR 0147). It works
   * signed out, since Google Play links to it from the store listing. */
  const steps = [
    t('Open Social Production and sign in.'),
    t('Go to Settings › Account.'),
    t(
      'Under Delete account, read what goes and what stays, type your name and tap Delete account.',
    ),
  ];
</script>

<div class="delete-account-page">
  <section class="page">
    <header class="page-header">
      <h1>{t('Delete your account')}</h1>
    </header>
    <p class="da-lede">
      {t(
        'You can delete your account yourself, in the app or the website, at any time. Nobody has to approve it.',
      )}
    </p>
    <ol class="da-steps">
      {#each steps as step, i (step)}
        <li><b>{i + 1}</b><span>{t(step)}</span></li>
      {/each}
    </ol>
    <a class="da-go" href={resolve('/settings')}>{t('Open Settings')}</a>
    <h2>{t('What happens')}</h2>
    <LeaveSummary hosted />
    <p class="da-note">
      {t(
        'The 30 days apply to accounts made in a web browser, whose keys a seed node holds. An account made in the phone or desktop app keeps its keys only on your devices, so deleting it there removes them at once.',
      )}
    </p>
    <p class="da-note">
      {t(
        'Lost your 24 words and can’t sign in? Without them nobody can act for your account, the people who run the network included. Your posts stay as they are, and your account counts as inactive after 7 days.',
      )}
    </p>
  </section>
</div>
