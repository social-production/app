<script lang="ts">
  import Loading from '#lib/components/loading/Loading.svelte';
  import { indexWait } from '#lib/stores/indexWait.svelte.ts';
  import { tick, untrack } from 'svelte';

  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import type { ResolvedPathname } from '$app/types';
  import CommentActivityCard from '#lib/components/cards/CommentActivityCard.svelte';
  import PersonalSpaceCard from '#lib/components/cards/PersonalSpaceCard.svelte';
  import ProjectActivityCard from '#lib/components/cards/ProjectActivityCard.svelte';
  import SpaceCard from '#lib/components/cards/SpaceCard.svelte';
  import InfiniteSentinel from '#lib/components/InfiniteSentinel.svelte';
  import { regionLink, type RegionActivity } from '#lib/domain/regionFeed.ts';

  import { rememberedAccount } from '#lib/services/account.ts';
  import { connection, personHere } from '#lib/stores/connection.svelte.ts';
  import { readFeedCopy, saveFeedCopy } from '#lib/stores/feedCopies.ts';
  import { pageGate } from '#lib/stores/pageGate.svelte.ts';
  import { onReturn } from '#lib/stores/returns.ts';

  import EmptyFeedEnd from '#lib/components/empty/FeedEnd.svelte';
  import { keepRow, type FeedTypes } from '#lib/domain/feedTypes.ts';
  import { keepFeedFilters, readFeedFilters } from '#lib/stores/feedFilters.ts';
  import { blockedSet } from '#lib/services/blocks.ts';

  import { CatchUp } from './catchUp.svelte.ts';
  import FeedHeader from './FeedHeader.svelte';
  import HomeFeedEmpty from './HomeFeedEmpty.svelte';
  import { homeFeed } from './feedKeep.svelte.ts';
  import { FeedPlace, photoGate, photoWarmer } from './feedPlace.svelte.ts';
  import { copyOf, lookAtHome, showCopy, type HomeFeedCopy } from './homeFeedCopy.svelte.ts';
  import NewPosts from './NewPosts.svelte';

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
  const signedIn = $derived(!!personHere());
  // The filters last across reloads, on this device.
  const saved = readFeedFilters('home', { type: [], sort: 'trending', window: 'all' });
  feed.public.sort = saved.sort;
  feed.public.window = saved.window;
  let filter = $state<FeedTypes>(saved.type);
  $effect(() => keepFeedFilters('home', { type: filter, sort: feed.sort, window: feed.window }));
  let sheetOpen = $state(false);
  const allRows = $derived(feed.rows.filter((row) => keepRow(row, filter)));
  // Cards show once the whole feed and their photos are in (feedPlace.svelte.ts).
  let fromCopy = $state(false);
  // Coming back to it: all its cards are there for your place among them.
  let returning = $state(false);
  const gate = photoGate(
    () => (feed.settled ? allRows : []),
    () => returning,
  );
  const rows = $derived(gate.rows);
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

  // Coming back to the same feed: its cards and your place, then a quiet look for news (ADR 0176).
  const feedKey = (): string => `home|${search}|${page.url.search}`;
  let first = true;
  const place = new FeedPlace(feedKey, () => rows.map((row) => row.key));
  const me = $derived(personHere());
  const warm = photoWarmer();
  const news = new CatchUp(
    () => lookAtHome(feed, (row) => keepRow(row, filter), me, warm),
    () => feed.loadedAt,
  );
  $effect(() =>
    onReturn(
      () => void news.check(),
      () => news.renew(),
    ),
  );
  // Joined a channel in Discover, opened from this empty feed: fill it.
  $effect(() => {
    const fill = () => void (allRows.length === 0 && feed.reload(signedIn));
    window.addEventListener('sp:joined', fill);
    return () => window.removeEventListener('sp:joined', fill);
  });

  // A fresh start opens on the last feed this device showed, before the connection is made.
  const [nav] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  const reloaded = nav?.type === 'reload';
  const tab = (): string => `${feed.scope}:${feed.audience}`;
  const keeper = (): string => rememberedAccount() ?? 'guest';
  const plain = $derived(!search && !regionLink(page.url.searchParams));
  untrack(() => {
    if (!plain || feed.rows.length > 0) return;
    const copy = readFeedCopy<HomeFeedCopy>(keeper(), tab());
    const same = copy?.scope === feed.scope && copy.audience === feed.audience;
    if (copy && same && copy.sort === feed.sort && copy.window === feed.window) {
      showCopy(feed, copy);
      fromCopy = true;
    }
  });
  $effect(() => {
    if (!plain || !hydrated || !feed.settled || feed.error) return;
    // An empty one too: a start on it has nothing to wait for.
    saveFeedCopy(keeper(), tab(), copyOf(feed));
  });

  $effect(() => {
    void search;
    const viewer = signedIn;
    const link = regionLink(page.url.searchParams);
    const key = link ? page.url.search : '';
    // No connection (yet): what this device kept stays on screen.
    const { status } = connection.current;
    if (!hydrated || status === 'connecting' || (status === 'offline' && fromCopy)) return;
    untrack(() => {
      const back = first ? place.take() : null;
      returning = back !== null;
      const kept = first && feed.settled && feed.signedIn === viewer && feed.shownFor === feedKey();
      first = false;
      feed.shownFor = feedKey();
      const copied = fromCopy && feed.signedIn === viewer;
      const empty = feed.rows.length === 0;
      if (copied || (kept && !empty)) {
        // After SvelteKit puts back the old scroll position, which would undo this.
        if (back) void tick().then(() => requestAnimationFrame(() => place.returnTo(back)));
        // Reloading the page asks for the newest posts; opening the app doesn't.
        const now = fromCopy && (reloaded || empty);
        pageGate.whenWhole(() => void (now ? news.renew() : news.check(fromCopy)));
        return;
      }
      fromCopy = false;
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

  let blocked = $state<ReadonlySet<string>>(new Set());
  $effect(() => void blockedSet().then((b) => (blocked = b)));
</script>

<section class="feed-page">
  <FeedHeader
    {feed}
    {signedIn}
    guest={connection.current.status === 'signed-out'}
    bind:filter
    bind:open={sheetOpen}
  />

  <NewPosts {news} />
  <div class="stack" bind:this={place.stack} onclickcapture={place.noteOpened}>
    {#if (!feed.settled || feed.loading || allRows.length > 0) && rows.length === 0 && !feed.error}
      <Loading note={indexWait.on} />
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
          <PersonalSpaceCard
            card={row.card}
            onSignal={(next) => feed.signal(row.card, next)}
            {blocked}
          />
        {:else}
          <SpaceCard card={row.card} onSignal={(next) => feed.signal(row.card, next)} {blocked} />
        {/if}
      {/each}
      {#if rows.length < allRows.length && !pageGate.closed}<Loading />{/if}
      <InfiniteSentinel
        disabled={!hydrated || !feed.hasMore || feed.loading || rows.length < allRows.length}
        onMore={() => void feed.more()}
      />
      {#if !feed.hasMore}<EmptyFeedEnd />{/if}
    {/if}
  </div>
</section>
