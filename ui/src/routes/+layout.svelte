<script lang="ts">
  import type { Snippet } from 'svelte';

  import DeletingHost from '#lib/features/account/DeletingHost.svelte';
  import BorrowHost from '#lib/features/borrow/BorrowHost.svelte';
  import CallHost from '#lib/features/calls/CallHost.svelte';
  import MapHost from '#lib/features/map/MapHost.svelte';
  import DonateHost from '#lib/features/projects/assets/DonateHost.svelte';
  import UpdateOffer from '#lib/features/network/UpdateOffer.svelte';
  import SearchOverlay from '#lib/features/search/SearchOverlay.svelte';
  import AppShell from '#lib/features/shell/AppShell.svelte';
  import HeldVoteHost from '#lib/features/shell/HeldVoteHost.svelte';
  import PhotoCropHost from '#lib/features/shell/PhotoCropHost.svelte';
  import ShareHost from '#lib/features/shell/ShareHost.svelte';
  import { refreshOnReturn } from '#lib/features/shell/refreshOnReturn.ts';
  import { settleOnce } from '#lib/features/shell/settleDevice.ts';
  import { followViewportTop } from '#lib/features/shell/viewportTop.ts';
  import { warmRoutes } from '#lib/features/shell/warmRoutes.ts';

  import '../app.css';

  let { children }: { children: Snippet } = $props();

  // Back in the app after a while: the page checks for news and stays as it is (ADR 0176); `round`
  // remounts one that can't.
  let round = $state(0);
  $effect(() => refreshOnReturn(() => round++));
  // iPhone: keeps a chat's top tabs in sight while the keyboard slides the page.
  $effect(() => followViewportTop());
  // This device among your others: its name in the list, or signing out if it was removed.
  $effect(() => settleOnce());
  // A tap on a feed card waits only for data: the common pages' code loads while idle.
  $effect(() => warmRoutes());
</script>

<!-- Pages that need an account wrap themselves in AccountGate; the feed and about are public. -->
<AppShell>
  {#key round}{@render children()}{/key}
  {#snippet mapPanel(close: () => void)}<MapHost onClose={close} />{/snippet}
</AppShell>
<HeldVoteHost />
<CallHost />
<PhotoCropHost />
<ShareHost />
<DonateHost />
<BorrowHost />
<SearchOverlay />
<UpdateOffer />
<DeletingHost />
