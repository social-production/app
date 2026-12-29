<script lang="ts">
  import { indexWait } from '#lib/stores/indexWait.svelte.ts';
  import { t } from '#lib/i18n/index.ts';
  import { tick, untrack } from 'svelte';

  import StartingNote from '#lib/components/loading/StartingNote.svelte';
  import SkeletonRows from '#lib/components/loading/SkeletonRows.svelte';
  import CommentActivityCard from '#lib/components/cards/CommentActivityCard.svelte';
  import PersonalSpaceCard from '#lib/components/cards/PersonalSpaceCard.svelte';
  import EmptyState from '#lib/components/empty/EmptyState.svelte';
  import FeedEnd from '#lib/components/empty/FeedEnd.svelte';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import { FEED_WINDOWS } from '#lib/domain/feedTypes.ts';
  import InfiniteSentinel from '#lib/components/InfiniteSentinel.svelte';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import SegmentedChoice from '#lib/components/SegmentedChoice.svelte';
  import {
    forAudience,
    profileRows,
    type ProfileAudience,
    type ProfileTab,
  } from '#lib/domain/profileFeed.ts';
  import type { FeedSort } from '#lib/domain/projects.ts';

  import { connection } from '#lib/stores/connection.svelte.ts';

  import { keepFeedFilters, readFeedFilters } from '#lib/stores/feedFilters.ts';
  import { onReturn } from '#lib/stores/returns.ts';
  import { CatchUp } from './catchUp.svelte.ts';
  import { FeedPlace, keptFeed, photoGate, photoWarmer } from './feedPlace.svelte.ts';
  import FeedLook from './FeedLook.svelte';
  import { lookAtCards } from './lookAtCards.ts';
  import NewPosts from './NewPosts.svelte';
  import { ProfileFeedState } from './profileFeedState.svelte.ts';

  /**
   * A person's profile feed (Profiles and Comments mockups §2): Global's tab row (All, Posts,
   * Comments, Projects) with one filter button, the Global rows, and their comments as
   * comment rows (ADR 0107).
   */
  let { agent }: { agent?: string } = $props();

  // Your own profile (/profile) passes no key: it is the signed-in person's.
  const me = connection.current.status === 'connected' ? connection.current.agent : '';
  // The page is re-created per person ({#key}), so reading `agent` once is intended.
  // svelte-ignore state_referenced_locally
  const who = agent ?? me;
  // svelte-ignore state_referenced_locally
  const own = agent === undefined; // re-created per person, as `who` above
  // Coming back to this profile soon after: the same rows at the same place (feedPlace.svelte.ts).
  const key = `profile|${who}`;
  const place = new FeedPlace(
    () => key,
    (): string[] => shown.map((row) => row.key),
  );
  const back = place.take();
  const kept = keptFeed(key, back !== null, () => new ProfileFeedState(who, me, own));
  const profile = kept.value;
  const feed = profile.feed;
  // The filters last across reloads, on this device; a profile starts on Most recent.
  const saved = readFeedFilters('profile', { type: [], sort: 'recent', window: 'all' });
  if (!kept.kept) feed.window = saved.window;
  $effect(() => keepFeedFilters('profile', { type: [], sort: feed.sort, window: feed.window }));
  let tab = $state<ProfileTab>(profile.tab);
  let open = $state(false);
  let audience = $state<ProfileAudience>(profile.audience);
  $effect(() => {
    profile.tab = tab;
    profile.audience = audience;
  });
  const audiences: { value: ProfileAudience; label: string }[] = [
    { value: 'all', label: t('Everything') },
    { value: 'public', label: t('Public only') },
  ];
  const name = $derived(profile.name);
  const sheetTitle = $derived(
    name ? t("Show on {name}'s profile", { name }) : t('Show on this profile'),
  );

  const tabs: { value: ProfileTab; label: string }[] = [
    { value: 'all', label: t('All') },
    { value: 'posts', label: t('Posts') },
    { value: 'comments', label: t('Comments') },
    { value: 'projects', label: t('Projects') },
  ];
  const sorts: { value: FeedSort; label: string }[] = [
    { value: 'recent', label: t('Newest') },
    { value: 'top', label: t('Top') },
    { value: 'oldest', label: t('Oldest') },
  ];
  const nobodyYet = (who: string, comments: boolean): string =>
    comments
      ? t('When {name} comments, it shows here.', { name: who })
      : t('When {name} posts or starts something, it shows here.', { name: who });
  const unnamedYet = (comments: boolean): string =>
    comments
      ? t('When they comment, it shows here.')
      : t('When they post or start something, it shows here.');
  // Each tab's empty line (Scope Filters mockups §2), naming the person.
  const empty = $derived.by(() => {
    const comments = tab === 'comments';
    const kinds = {
      all: t('posts or projects'),
      posts: t('posts'),
      comments: t('comments'),
      projects: t('projects'),
    };
    const noun = kinds[tab];
    return {
      title: t('No {noun} yet', { noun: t(noun) }),
      text: own
        ? t('What you share shows up here.')
        : name
          ? nobodyYet(name, comments)
          : unnamedYet(comments),
    };
  });
  // ADR 0112: someone who keeps their posts to followers.
  const cards = $derived(
    profile.postsHidden ? feed.items.filter((c) => c.mode !== 'post') : feed.items,
  );
  const rows = $derived(
    forAudience(profileRows(cards, profile.comments, tab, feed.sort), own ? audience : 'all'),
  );
  // Rows show once everything is read and their photos are in.
  const gate: { readonly rows: typeof rows } = photoGate(() => (profile.settled ? rows : []));
  const shown = $derived(gate.rows);

  $effect(() => {
    untrack(() => {
      if (kept.kept && back)
        void tick().then(() => requestAnimationFrame(() => place.returnTo(back)));
      else void profile.load(saved.sort);
    });
  });

  const warm = photoWarmer();
  const news = new CatchUp(
    () => lookAtCards(feed, me, warm),
    () => feed.loadedAt,
  );
  $effect(() => onReturn(() => void news.check()));
</script>

<header class="feed-header profile-feed-header">
  <div class="feed-tabs">
    <div class="feed-tablist" role="tablist" aria-label={t('Show on this profile')}>
      {#each tabs as tb (tb.value)}
        <button
          type="button"
          role="tab"
          aria-selected={tab === tb.value}
          class:on={tab === tb.value}
          onclick={() => (tab = tb.value)}>{t(tb.label)}</button
        >
      {/each}
    </div>
    <FeedLook />
    <button
      type="button"
      class="feed-tune"
      class:narrowed={feed.sort !== 'recent' || feed.window !== 'all'}
      aria-label={t('Profile filters')}
      aria-haspopup="dialog"
      title={t('Profile filters')}
      onclick={() => (open = true)}
    >
      <ToolbarIcon name="filter" />
    </button>
  </div>
</header>

<NewPosts {news} />
<section class="feed-stack" bind:this={place.stack} onclickcapture={place.noteOpened}>
  {#if feed.error}
    <EmptyState icon="info" title={t("This profile didn't load")} text={feed.error} />
  {:else if !profile.settled || (feed.loading && rows.length === 0) || (rows.length > 0 && shown.length === 0)}
    <StartingNote on={indexWait.on} /><SkeletonRows count={2} />
  {:else if rows.length === 0 && feed.window !== 'all'}
    <EmptyState icon="filter" title={t('Nothing in this time')} text={t('Try a longer time.')}>
      <button
        class="empty-action"
        type="button"
        onclick={() => ((feed.window = 'all'), void feed.reload())}>{t('Show all time')}</button
      >
    </EmptyState>
  {:else if rows.length === 0}
    <EmptyState
      icon={tab === 'comments' ? 'message' : tab === 'projects' ? 'layers' : 'doc'}
      title={empty.title}
      text={empty.text}
    />
  {:else}
    {#each shown as row (row.key)}
      {#if 'comment' in row}
        <CommentActivityCard comment={row.comment} you={row.comment.author === me} />
      {:else}
        <PersonalSpaceCard card={row.card} onSignal={(next) => feed.signal(row.card, next)} />
      {/if}
    {/each}
    {#if tab !== 'comments'}
      <InfiniteSentinel disabled={!feed.hasMore || feed.loading} onMore={() => void feed.more()} />
    {/if}
    {#if !feed.hasMore || tab === 'comments'}<FeedEnd />{/if}
  {/if}
</section>

<OverlaySheet
  {open}
  title={sheetTitle}
  labelledById="profile-filter-title"
  rootClass="shell feed-filter-sheet"
  onClose={() => (open = false)}
>
  <div class="feed-filter-groups">
    <section>
      <h3>{t('Sort')}</h3>
      <SegmentedChoice
        value={feed.sort}
        ariaLabel={t('Sort profile feed')}
        options={sorts}
        onChange={(v) => ((feed.sort = v), void feed.reload())}
      />
    </section>
    <section>
      <h3>{t('When')}</h3>
      <SegmentedChoice
        value={feed.window}
        ariaLabel={t('Profile time window')}
        options={FEED_WINDOWS}
        onChange={(v) => ((feed.window = v), void feed.reload())}
      />
    </section>
    {#if own}
      <section>
        <h3>{t('Who can see')}</h3>
        <SegmentedChoice
          value={audience}
          ariaLabel={t('Who can see')}
          options={audiences}
          onChange={(v) => (audience = v)}
        />
      </section>
    {/if}
  </div>
  {#snippet footer()}
    <div class="sheet-actions">
      <button class="sheet-submit" type="button" onclick={() => (open = false)}
        >{t('Show results')}</button
      >
    </div>
  {/snippet}
</OverlaySheet>
