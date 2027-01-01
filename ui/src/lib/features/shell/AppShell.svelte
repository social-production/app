<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { Snippet } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import CreateFab from '#lib/components/shell/CreateFab.svelte';
  import LeftRail from '#lib/components/shell/LeftRail.svelte';
  import MobileBottomNav from '#lib/components/shell/MobileBottomNav.svelte';
  import MobileMoreSheet from '#lib/components/shell/MobileMoreSheet.svelte';
  import Topbar from '#lib/components/shell/Topbar.svelte';
  import { appearance, setAppearance } from '#lib/stores/appearance.svelte.ts';
  import '#lib/stores/displayZone.svelte.ts';
  import { chatChrome } from '#lib/stores/chatChrome.svelte.ts';
  import { connection, personHere } from '#lib/stores/connection.svelte.ts';
  import { messageBadge } from '#lib/stores/messageBadge.svelte.ts';
  import { myScopes } from '#lib/stores/myScopes.svelte.ts';
  import { openSearch } from '#lib/stores/searchOverlay.svelte.ts';
  import * as bell from '#lib/stores/notifications.svelte.ts';
  import { viewer } from '#lib/stores/viewer.svelte.ts';
  import { countActionable } from '#lib/domain/activityRail.ts';
  import { activityRail } from '#lib/stores/activityRail.svelte.ts';
  import { refreshActivityRail } from './activityRailLoop.ts';
  import AuthActionNotice from './AuthActionNotice.svelte';
  import { railLinks } from './myScopesLoop.ts';
  import { startShellLoops } from './shellLoops.svelte.ts';
  import { MapToggle } from './mapToggle.svelte.ts';
  import { createLinks, surfaceLinks } from './createLinks.ts';
  import { feedLook, setFeedRoom } from '#lib/stores/feedLook.svelte.ts';
  import { feedAttributes, frameWidth } from './frameWidth.ts';
  import { navTabs } from './navTabs.ts';
  import { RailChoice } from './railChoice.svelte.ts';
  import { railSwipe } from './railSwipe.ts';
  import { provideShellContexts } from './shellContexts.ts';
  import RightRailPanel from './RightRailPanel.svelte';
  import ScopeDiscoverSheet from './ScopeDiscoverSheet.svelte';
  import ShellPage from './ShellPage.svelte';
  import { isFeedSurface, ScrollChrome, slidesBars } from './scrollChrome.svelte.ts';
  import '#lib/components/shell/shell.css';
  import '#lib/components/styles/additions.css';
  import '#lib/components/styles/ux/index.css';

  /**
   * The app frame: top bar, left and right rails, the map overlay, the bottom nav and More
   * sheet on phones, and the + menu. Background loops live in shellLoops.svelte.ts. Ported from
   * web/src/lib/app/shell/AppShell.svelte (same classes and layout).
   */
  let { children, mapPanel }: { children: Snippet; mapPanel?: Snippet<[() => void]> } = $props();
  provideShellContexts();

  let compact = $state(true);
  let leftOpen = $state(false);
  let rightOpen = $state(false);
  let moreOpen = $state(false);
  let discover = $state({ open: false, query: '' });
  // An empty Home asks for it too (HomeFeedEmpty, owner 26 Dec 2026).
  $effect(() => {
    const open = () => void (discover = { open: true, query: '' });
    window.addEventListener('sp:discover', open);
    return () => window.removeEventListener('sp:discover', open);
  });
  // web's map panel over the content, or the `/map` page (mapToggle.ts, ADR 0085).
  const mapPage = $derived(page.url.pathname === '/map');
  const map = new MapToggle(
    () => ({ left: leftOpen, right: rightOpen, compact }),
    (r) => ([leftOpen, rightOpen] = [r.left, r.right]),
    () => ({ path: page.url.pathname, mapPage }),
  );

  const signedIn = $derived(connection.current.status === 'connected');
  // Whoever was signed in last, before the connection is made: the bars show theirs from the start.
  const here = $derived(!!personHere());
  // web's isAuthSurface: onboarding shows only the brand (no rails, bottom nav or "+").
  const authSurface = $derived(page.url.pathname === '/onboarding');
  const topbarHeight = $derived(compact ? 52 : 53);
  // web's immersiveChat: on phones an open detail chat hides the top bar and bottom nav.
  const immersive = $derived(compact && chatChrome.immersive);
  // Sign-up has its own logo, so the top bar goes as it does for an open chat.
  const shellTopbarHeight = $derived(immersive || authSurface ? 0 : topbarHeight);
  // On a computer a feed is as wide, and in as many columns, as this person chose (ADR 0203).
  let mainWidth = $state(0);
  $effect.pre(() => setFeedRoom(mainWidth, compact));
  const frameMaxWidth = $derived(
    frameWidth(page.url.pathname, {
      compact,
      rails: leftOpen || rightOpen,
      feed: feedLook.width,
    }),
  );
  const bottomNav = $derived(compact && !immersive ? 'var(--shell-bottom-nav-height)' : '0px');
  // Known to be signed out (not still connecting): no Notifications or Messages to offer.
  const guest = $derived(connection.current.status === 'signed-out');
  const tabs = $derived(navTabs(guest, bell.notifications.unread, messageBadge.unread));

  $effect(() => {
    const media = window.matchMedia('(max-width: 1080px)');
    const apply = (): void => {
      compact = media.matches;
      leftOpen = !media.matches; // desktop opens the networks rail, as in web
      rightOpen = false;
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  });

  startShellLoops();

  // The activity rail's badge counts cards you haven't opened or cleared.
  const railCount = $derived(
    countActionable(activityRail.items, activityRail.dismissed, activityRail.seen),
  );
  const railChoice = new RailChoice(
    () => railCount > 0 && !authSurface && !guest && !page.url.pathname.startsWith('/messages'),
    () => compact,
    () => (rightOpen = true),
  );

  // web's isFeedDiscoveryPath: the "+" sits on feeds, never on onboarding or over the map.
  const feed = $derived(!authSurface && !map.open && isFeedSurface(page.url.pathname));
  const showCreateFab = $derived(feed && !compact && !page.url.pathname.startsWith('/profile')); // not on profiles (mockups §2)
  // Phones: + lives in the bottom nav (ADR 0125), so the floating one only shows on wider screens.
  const docksCreate = $derived(compact && here && !immersive && !authSurface);
  let createOpen = $state(false);
  const toggleCreate = (): void => void ((moreOpen = false), (createOpen = !createOpen));
  // Scrolling down slides the bars away on phones, and a page's own floating bar everywhere
  // (scrollChrome.svelte.ts).
  const scroll = new ScrollChrome(() => ({
    on: !authSurface && !map.open && slidesBars(page.url.pathname) && !immersive,
    path: page.url.pathname,
  }));
  const slid = $derived(compact && scroll.hidden && !leftOpen && !rightOpen && !moreOpen);

  function isActive(href: string): boolean {
    const path = page.url.pathname;
    return href === '/' ? path === '/' : path.startsWith(href);
  }

  function closeCompact(): void {
    if (compact) leftOpen = rightOpen = false;
  }

  function toggleLeft(): void {
    leftOpen = !leftOpen;
    if (compact && leftOpen) rightOpen = false;
  }

  /** web's toggleMoreSheet: the phone "More" tab opens its own sheet, closing the rails. */
  function toggleMore(): void {
    moreOpen = !moreOpen;
    if (moreOpen) leftOpen = rightOpen = false;
  }

  function toggleRight(): void {
    rightOpen = guest ? false : !rightOpen;
    railChoice.made = true;
    if (compact && rightOpen) leftOpen = false;
    if (rightOpen) refreshActivityRail();
  }

  // Phones: swipe right for the left rail, left for the right rail (railSwipe.ts).
  $effect(() =>
    railSwipe(
      () => ({
        on: compact && !authSurface && !map.open && !mapPage && !moreOpen && !createOpen,
        left: leftOpen,
        right: rightOpen,
        // The activity rail is for signed-in people (Topbar hides its button too).
        rightRail: !guest,
      }),
      { openLeft: toggleLeft, openRight: toggleRight, close: closeCompact },
    ),
  );
</script>

<div
  class="shell"
  data-signed-in={signedIn}
  class:shell-compact={compact}
  class:shell-map-open={map.open || mapPage}
  class:shell-map-page={mapPage}
  class:feed-chrome-collapsed={immersive}
  class:shell-chrome-slid={slid}
  class:shell-page-bar-slid={slid || (!compact && scroll.hidden)}
  style={`--left-width: ${leftOpen && !compact && !authSurface ? '262px' : '0px'}; --right-width: ${rightOpen && !compact && !authSurface ? '292px' : '0px'}; --topbar-height: ${shellTopbarHeight}px; --topbar-natural-height: ${topbarHeight}px; --compact-content-offset: 0px; --shell-bottom-nav-offset: ${bottomNav}; --install-banner-offset: 0px; --shell-scroll-pad: ${bottomNav}; --shell-dock-safe-bottom: ${bottomNav === '0px' ? 'var(--shell-safe-bottom)' : '0px'}; --main-frame-max-width: ${frameMaxWidth};`}
>
  <Topbar
    {compact}
    collapsed={immersive || authSurface || slid}
    signedIn={here}
    {guest}
    viewerName={viewer.name}
    notificationCount={bell.notifications.unread}
    messageCount={messageBadge.unread}
    activityCount={railCount}
    {leftOpen}
    {rightOpen}
    {isActive}
    {toggleLeft}
    {toggleRight}
    mapOpen={map.open}
    toggleMap={() => map.toggle()}
    onSearch={openSearch}
    onSignIn={() => goto(resolve('/onboarding'))}
    auth={authSurface}
    theme={appearance.theme}
    onTheme={(theme) => setAppearance({ theme })}
  />

  {#if compact && (leftOpen || rightOpen)}
    <button
      aria-label={t('Close side panels')}
      title={t('Close side panels')}
      class="rail-backdrop"
      onclick={closeCompact}
    ></button>
  {/if}

  <section class="map-overlay" class:map-overlay--open={map.open} aria-hidden={!map.open}>
    {#if map.open}{@render mapPanel?.(() => map.close())}{/if}
  </section>

  <div class="content-grid" class:content-grid--map-open={map.open || mapPage}>
    <aside class="rail left-rail" data-open={leftOpen && !authSurface}>
      {#if !authSurface}
        <LeftRail
          channels={railLinks(myScopes.channels)}
          communities={railLinks(myScopes.communities)}
          invites={bell.notifications.invites}
          closePanels={closeCompact}
          onDiscover={(query) => (discover = { open: true, query })}
        />
      {/if}
    </aside>

    <main
      class="main-content"
      class:main-content-compact={compact}
      bind:clientWidth={mainWidth}
      {...feedAttributes(page.url.pathname)}
    >
      <div class="main-frame">
        <ShellPage>{@render children()}</ShellPage>
      </div>
      {#if showCreateFab || docksCreate}
        <CreateFab
          signedIn={here}
          links={createLinks}
          surfaces={surfaceLinks}
          signInHref={resolve('/onboarding')}
          hidden={slid}
          docked={docksCreate}
          bind:open={createOpen}
        />
      {/if}
    </main>

    <aside class="rail right-rail" data-open={rightOpen && !authSurface && !guest}>
      {#if rightOpen && !authSurface && !guest}
        <RightRailPanel onClose={closeCompact} />
      {/if}
    </aside>
  </div>

  {#if compact && !immersive && !authSurface}
    <MobileBottomNav
      {tabs}
      {isActive}
      moreActive={moreOpen}
      collapsed={slid || leftOpen || rightOpen}
      signUpHref={guest ? resolve('/onboarding') : null}
      onCreate={docksCreate ? toggleCreate : null}
      {createOpen}
      onMore={toggleMore}
      onNavigate={() => {
        closeCompact();
        moreOpen = false;
      }}
    />
    <MobileMoreSheet
      open={moreOpen}
      viewer={here ? { ...viewer, href: resolve('/profile') } : null}
      signInHref={resolve('/onboarding')}
      settingsHref={resolve('/settings')}
      aboutHref={resolve('/about')}
      networkHref={resolve('/network')}
      {isActive}
      theme={appearance.theme}
      onTheme={(theme) => setAppearance({ theme })}
      onClose={() => (moreOpen = false)}
    />
  {/if}
  <ScopeDiscoverSheet
    open={discover.open}
    initialQuery={discover.query}
    onClose={() => (discover.open = false)}
    onNavigate={closeCompact}
  />
  <AuthActionNotice />
</div>
