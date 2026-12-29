<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { beforeNavigate, goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';

  import { watchSheets } from '#lib/components/overlay/sheetWatch.ts';
  import SignInPrompt from '#lib/components/account/SignInPrompt.svelte';
  import {
    askToSignIn,
    authNotice,
    dismissAuthNotice,
    isGuest,
    stopAsking,
  } from '#lib/stores/authNotice.svelte.ts';
  import { connection } from '#lib/stores/connection.svelte.ts';
  import {
    forgetPlace,
    keepPlace,
    keptUrl,
    notePress,
    noteSheet,
    returnToPlace,
  } from '#lib/stores/signInPlace.ts';

  import { MEMBER_PAGES } from './memberPages.ts';

  import '#lib/components/styles/notice.css';

  /** web's AuthActionNotice, now only for why an account was signed out; and "Sign in to take
   * part" for a guest who tries something that needs an account, with the way back (ADR 0204). */
  let lastPath = '';
  watchSheets(noteSheet);

  function signIn(mode: 'login' | 'signup'): void {
    const next = keptUrl() ?? page.url.pathname + page.url.search;
    authNotice.asking = false; // the place stays kept
    void goto(`${resolve('/onboarding')}?mode=${mode}&next=${encodeURIComponent(next)}`);
  }

  // A link to a page for members asks here; typing its address still goes to the sign-up page.
  // The Sign in buttons go straight there, and come back here too.
  beforeNavigate(({ to, from, type, cancel }) => {
    if (!to || !from || (type !== 'link' && type !== 'goto') || !isGuest()) return;
    if (to.url.pathname === '/onboarding' && !to.url.search) keepPlace();
    if (from.url.pathname === '/onboarding' || !MEMBER_PAGES.includes(to.url.pathname)) return;
    cancel();
    askToSignIn(to.url.pathname + to.url.search);
  });

  const SIGNING_IN = ['/onboarding', '/link-device'];
  $effect(() => {
    if (connection.current.status !== 'connected') return;
    authNotice.asking = false;
    const kept = keptUrl();
    const { pathname, search, hash } = page.url;
    if (!kept || pathname === '/onboarding') return; // it goes back by itself
    if (kept === pathname + search + hash) void returnToPlace();
    else if (SIGNING_IN.includes(pathname)) void goto(kept, { replace: true });
    else forgetPlace();
  });

  $effect(() => {
    const path = page.url.pathname;
    if (lastPath && path !== lastPath) {
      dismissAuthNotice();
      stopAsking();
    }
    lastPath = path;
  });
</script>

<svelte:window onclickcapture={notePress} />

{#if authNotice.message}
  <div class="auth-action-notice" role="status">
    <span>{authNotice.message}</span>
    <a href={resolve('/onboarding')}>{t('Sign in')}</a>
    <button class="dismiss" type="button" aria-label={t('Dismiss')} onclick={dismissAuthNotice}
      >×</button
    >
  </div>
{/if}

<SignInPrompt open={authNotice.asking} onChoose={signIn} onClose={stopAsking} />
