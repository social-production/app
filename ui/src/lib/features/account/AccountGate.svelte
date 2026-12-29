<script lang="ts">
  import type { Snippet } from 'svelte';

  import { connect, rememberedAccount } from '#lib/services/account.ts';
  import { connection } from '#lib/stores/connection.svelte.ts';
  import { leaving } from '#lib/stores/leaving.svelte.ts';

  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';

  import LeaveDialogs from '#lib/components/account/LeaveDialogs.svelte';
  import ConnectionError from '#lib/components/loading/ConnectionError.svelte';
  import OpeningScreen from '#lib/components/loading/OpeningScreen.svelte';

  import '#lib/components/styles/onboarding.css';

  /** `guests`: signed-out people see the page too (web's public pages; reads go through the
   * gateway, holo/guest.ts). */
  let {
    children,
    guests = false,
  }: {
    children: Snippet;
    guests?: boolean;
  } = $props();

  // Whoever was signed in here last: the page starts before the connection is made. What it asks
  // waits for it, or is answered from what this device kept (ADR 0205).
  const ready = $derived(
    connection.current.status === 'connected' ||
      (guests && connection.current.status === 'signed-out') ||
      (connection.current.status === 'connecting' && !!rememberedAccount()),
  );

  // Leaving the page is changing your mind: nothing signs you out behind another one.
  $effect(() => () => leaving.stay());

  // The shell connects on every page; this only decides what an account-only page shows.
  // Signed out, it goes to the real sign-up page (owner, 2026-11-19: an inline one kept the
  // header and scrolled), which comes back here once you're in.
  const away = $derived(connection.current.status === 'signed-out' && !guests);
  $effect(() => {
    if (!away) return;
    const next = page.url.pathname + page.url.search;
    void goto(`${resolve('/onboarding')}?next=${encodeURIComponent(next)}`, {
      replaceState: true,
    });
  });
</script>

{#if ready}
  {@render children()}
{:else if connection.current.status === 'offline'}
  <ConnectionError
    reason={connection.current.reason}
    onRetry={() => void connect()}
    onSignIn={() => void leaving.leave()}
  />
{:else}
  <OpeningScreen />
{/if}

<LeaveDialogs {leaving} />
