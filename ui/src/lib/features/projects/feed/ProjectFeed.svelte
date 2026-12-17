<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { beforeNavigate } from '$app/navigation';

  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import type { ResolvedPathname } from '$app/types';
  import LoadingLine from '#lib/components/loading/LoadingLine.svelte';
  import SkeletonRows from '#lib/components/loading/SkeletonRows.svelte';
  import CommentActivityCard from '#lib/components/cards/CommentActivityCard.svelte';
  import PersonalSpaceCard from '#lib/components/cards/PersonalSpaceCard.svelte';
  import ProjectActivityCard from '#lib/components/cards/ProjectActivityCard.svelte';
  import SpaceCard from '#lib/components/cards/SpaceCard.svelte';
  import InfiniteSentinel from '#lib/components/InfiniteSentinel.svelte';
  import {
    PHOTO_MODES,
    postPhotoSource,
    readyPosts,
    warmPostPhotos,
  } from '#lib/components/cards/postPhotoSource.ts';
  import { SvelteSet } from 'svelte/reactivity';
  import { regionLink, type RegionActivity } from '#lib/domain/regionFeed.ts';

  import { connection } from '#lib/stores/connection.svelte.ts';

  import EmptyFeedEnd from '#lib/components/empty/FeedEnd.svelte';
  import { keepRow, type FeedTypes } from '#lib/domain/feedTypes.ts';
  import { keepFeedFilters, readFeedFilters } from '#lib/stores/feedFilters.ts';

  import FeedHeader from './FeedHeader.svelte';
  import HomeFeedEmpty from './HomeFeedEmpty.svelte';
  import { homeFeed, leaveFeed, resumeFeed } from './feedKeep.svelte.ts';

  import '#lib/components/styles/feed.css';

  /**
   * web's PublicFeed (projects only until threads/events land): scope, audience, filter, sort,
   * window, cards; Region (ADR 0084, 0085) has its own centre, radius and online list.
   */
  let { search = '' }: { search?: string } = $props();

  const { feed, box } = homeFeed();
  $effect.pre(() => {
    box.search = search;
  });
  const signedIn = $derived(connection.current.status === 'connected');
  // The filters last across reloads, on this device.
  const saved = readFeedFilters('home', { type: [], sort: 'trending', window: 'all' });
  feed.public.sort = saved.sort;
  feed.public.window = saved.window;
  let filter = $state<FeedTypes>(saved.type);
  $effect(() => keepFeedFilters('home', { type: filter, sort: feed.sort, window: feed.window }));
  let sheetOpen = $state(false);
  const allRows = $derived(feed.rows.filter((row) => keepRow(row, filter)));
  // Posts show once their photos are here, so a card never paints its text first and its
  // photo a moment later (owner, 2026-12-14). Cards show in order up to the first post still
  // waiting; `warmPostPhotos` gives up only after 20 s, so a lost photo can't hold the feed forever.
  const photos = postPhotoSource();
  // Photos this page has already loaded count as warm, so coming back to the feed shows every
  // card at once and Back can scroll to the one you opened (it used to wait, and land on top).
  const warmed = new SvelteSet<string>(readyPosts);
  const postOf = (row: (typeof allRows)[number]): string | null =>
    'card' in row && PHOTO_MODES.has(row.card.mode) ? row.card.id : null;
  const rows = $derived.by(() => {
    if (!feed.settled) return [];
    const waiting = allRows.findIndex((row) => {
      const post = postOf(row);
      return post !== null && !warmed.has(post);
    });
    return waiting < 0 ? allRows : allRows.slice(0, waiting);
  });
  $effect(() => {
    const fresh = allRows
      .map(postOf)
      .filter((p): p is string => p !== null && !untrack(() => warmed.has(p)));
    if (fresh.length === 0) return;
    void warmPostPhotos(photos, fresh).then(() => fresh.forEach((p) => warmed.add(p)));
  });
  const narrowed = $derived(filter.length > 0 || feed.window !== 'all');

  // The Region centre is read once the connection settles (your default place is kept under
  // your key). The map's "Open as list" opens Region on its place (also while the feed shows).
  let hydrated = $state(false);
  let followed = '';
  $effect(() => {
    const current = connection.current;
    if (hydrated || current.status === 'connecting') return;
    untrack(() => {
      feed.region.hydrate(current.status === 'connected' ? current.agent : null);
      hydrated = true;
    });
  });

  // Coming back to the same feed: keep its cards and your place instead of reloading.
  const feedKey = (): string => `${search}|${signedIn}|${page.url.search}`;
  let first = true;
  let stack: HTMLDivElement | undefined = $state();
  let opened: string | null = null;
  beforeNavigate(() => leaveFeed(feedKey(), window.scrollY, opened));

  /** The card you tapped, so coming back puts it at the top (owner, 2026-12-10). */
  function noteOpened(event: MouseEvent): void {
    let el = event.target instanceof Element ? event.target : null;
    while (el && el.parentElement !== stack) el = el.parentElement;
    const at = el && stack ? Array.prototype.indexOf.call(stack.children, el) : -1;
    opened = rows[at]?.key ?? null;
  }

  /** Back on the feed: the card you opened just under the top bar, else where you were. Cards
   * still waiting for their photos are tried again for a moment, until you scroll yourself. */
  let moved = false;
  const onMove = (): void => void (moved = true);
  function returnTo(back: { y: number; card: string | null }, tries = 20): void {
    if (tries === 20)
      for (const event of ['wheel', 'touchstart', 'keydown'] as const)
        addEventListener(event, onMove, { once: true, passive: true });
    const at = back.card ? rows.findIndex((row) => row.key === back.card) : -1;
    const card = at >= 0 ? stack?.children[at] : undefined;
    const tall = document.documentElement.scrollHeight - innerHeight >= back.y;
    if (moved) return;
    if (!card && tries > 0 && (back.card || !tall))
      return void setTimeout(() => returnTo(back, tries - 1), 100);
    if (!card) return void scrollTo({ top: back.y });
    const y = card.getBoundingClientRect().top + window.scrollY;
    // Scrolling down slides the top bar away; scrolling up brings it back over the card.
    const bar = parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue('--topbar-height'),
    );
    const top = y - 8 - (y - 8 < window.scrollY ? (Number.isFinite(bar) ? bar : 56) : 0);
    scrollTo({ top: Math.max(0, top) });
  }

  $effect(() => {
    void search;
    const viewer = signedIn;
    const link = regionLink(page.url.searchParams);
    const key = link ? page.url.search : '';
    if (!hydrated) return;
    untrack(() => {
      const back = first ? resumeFeed(feedKey()) : null;
      first = false;
      if (back !== null && feed.rows.length > 0) {
        // After SvelteKit puts back the old scroll position, which would undo this.
        void tick().then(() => requestAnimationFrame(() => returnTo(back)));
        return;
      }
      if (link && key !== followed) {
        followed = key;
        void feed.openRegion(link, viewer);
      } else void feed.reload(viewer);
    });
  });

  /** "Maya Kim proposed this" over a card by someone you follow (ADR 0107). */
  // Home and Global name the person you follow over their cards, with their picture (Profiles
  // and Comments §1); Region shows the plain public card.

  /** An activity's project page, with web's `?activity=`. */
  const activityHref = (a: RegionActivity): ResolvedPathname =>
    `${resolve('/projects/[id]', { id: a.parentId })}?activity=${a.id}` as ResolvedPathname;
</script>

<section class="feed-page">
  <FeedHeader
    {feed}
    {signedIn}
    guest={connection.current.status === 'signed-out'}
    bind:filter
    bind:open={sheetOpen}
  />

  <div class="stack" bind:this={stack} onclickcapture={noteOpened}>
    {#if (!feed.settled || feed.loading || allRows.length > 0) && rows.length === 0 && !feed.error}
      <LoadingLine /><SkeletonRows count={4} />
    {:else if feed.error || allRows.length === 0 || (feed.shownScope === 'region' && !feed.region.hasCenter)}
      <HomeFeedEmpty
        error={feed.error}
        scope={feed.shownScope}
        hasPlace={feed.region.hasCenter}
        {narrowed}
        {search}
        onChoosePlace={() => (sheetOpen = true)}
        onClear={() => ((filter = []), void feed.setWindow('all'))}
      />
    {:else}
      {#each rows as row (row.key)}
        {#if 'activity' in row}
          <ProjectActivityCard item={row.activity} href={activityHref(row.activity)} />
        {:else if 'comment' in row}
          <CommentActivityCard comment={row.comment} />
        {:else if row.source === 'personal'}
          <PersonalSpaceCard card={row.card} onSignal={(next) => feed.signal(row.card, next)} />
        {:else}
          <SpaceCard card={row.card} onSignal={(next) => feed.signal(row.card, next)} />
        {/if}
      {/each}
      {#if rows.length < allRows.length}<SkeletonRows count={1} />{/if}
      <InfiniteSentinel
        disabled={!feed.hasMore || feed.loading || rows.length < allRows.length}
        onMore={() => void feed.more()}
      />
      {#if !feed.hasMore}<EmptyFeedEnd />{/if}
    {/if}
  </div>
</section>
