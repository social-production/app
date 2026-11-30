<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { ResolvedPathname } from '$app/types';
  import CountBadge from '#lib/components/icons/CountBadge.svelte';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';

  interface Tab {
    href: ResolvedPathname;
    label: string;
    icon: string;
    badge?: number;
  }

  interface Props {
    tabs: Tab[];
    moreActive?: boolean;
    collapsed?: boolean;
    /** Signed out: a Sign up pill in the middle of the bar (Detail Pages Cleanup §4). */
    signUpHref?: ResolvedPathname | null;
    /** Signed in: + sits in the middle of the bar and opens the create menu (owner, 2026-11-30). */
    onCreate?: (() => void) | null;
    createOpen?: boolean;
    isActive: (href: string) => boolean;
    onMore: () => void;
    onNavigate?: () => void;
  }

  let {
    tabs,
    moreActive = false,
    collapsed = false,
    signUpHref = null,
    onCreate = null,
    createOpen = false,
    isActive,
    onMore,
    onNavigate,
  }: Props = $props();

  // + goes in the middle: Home, Notifications, +, Messages, More.
  const half = $derived(Math.ceil(tabs.length / 2));
</script>

<nav
  aria-label={t('Primary mobile')}
  class="mobile-bottom-nav"
  class:guest={!!signUpHref}
  class:chrome-collapsed={collapsed}
  aria-hidden={collapsed}
>
  <!-- eslint-disable svelte/no-navigation-without-resolve -- hrefs arrive resolved (ResolvedPathname) -->
  {#snippet tabLink(tab: Tab)}
    <a
      aria-label={tab.label}
      aria-current={isActive(tab.href) ? 'page' : undefined}
      class:active-link={isActive(tab.href)}
      class="bottom-nav-item"
      href={tab.href}
      onclick={onNavigate}
    >
      <span class="bottom-nav-icon">
        <ToolbarIcon name={tab.icon} />
        {#if tab.badge && tab.badge > 0}
          <CountBadge count={tab.badge} />
        {/if}
      </span>
    </a>
  {/snippet}
  {#each tabs.slice(0, half) as tab (tab.href)}{@render tabLink(tab)}{/each}
  {#if onCreate}
    <button
      aria-label={t('Create')}
      title={t('Create')}
      class="bottom-nav-item bottom-nav-create"
      class:active-link={createOpen}
      aria-expanded={createOpen}
      aria-haspopup="menu"
      type="button"
      onclick={onCreate}
    >
      <span class="bottom-nav-icon" aria-hidden="true"><ToolbarIcon name="create" /></span>
    </button>
  {/if}
  {#each tabs.slice(half) as tab (tab.href)}{@render tabLink(tab)}{/each}
  <!-- eslint-enable svelte/no-navigation-without-resolve -->
  {#if signUpHref}
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved by the shell -->
    <a class="bottom-nav-signup" href={signUpHref} onclick={onNavigate}>{t('Sign up')}</a>
  {/if}

  <button
    aria-label={t('More')}
    title={t('More')}
    class="bottom-nav-item"
    class:active-link={moreActive}
    aria-expanded={moreActive}
    aria-haspopup="dialog"
    type="button"
    onclick={onMore}
  >
    <span class="bottom-nav-icon" aria-hidden="true">
      <ToolbarIcon name="list" />
    </span>
  </button>
</nav>

<style>
  /*
    ADR 0096: a floating capsule, not an edge-to-edge bar. The page scrolls under it and
    shows through the blur. ADR 0125 (owner's mockup, 2026-11-30): icons only, every button
    the same width whichever is selected; the current one gets a soft green pill behind a
    solid icon, and + sits in the middle as a button like the rest.
  */
  .mobile-bottom-nav {
    position: fixed;
    left: calc(var(--shell-nav-margin-x) + var(--shell-safe-left));
    right: calc(var(--shell-nav-margin-x) + var(--shell-safe-right));
    bottom: calc(var(--shell-nav-margin-bottom) + var(--shell-safe-bottom));
    z-index: var(--z-shell-nav);
    box-sizing: border-box;
    display: flex;
    gap: 0;
    height: var(--shell-nav-capsule-height);
    margin: 0;
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--float-border);
    border-radius: 999px;
    background: var(--float-background);
    box-shadow: var(--float-shadow);
    -webkit-backdrop-filter: var(--float-blur);
    backdrop-filter: var(--float-blur);
    transition:
      transform 0.22s ease,
      visibility 0s;
    will-change: transform;
  }

  /* Owner, 2026-11-30: "too wide". Five buttons in a capsule that fits them, centred. */
  .mobile-bottom-nav:not(.guest) {
    left: 0;
    right: 0;
    width: min(calc(100% - 2 * var(--shell-nav-margin-x)), 320px);
    margin: 0 auto;
  }

  .mobile-bottom-nav.chrome-collapsed {
    transform: translateY(
      calc(100% + var(--shell-nav-margin-bottom) + var(--shell-safe-bottom) + 12px)
    );
    pointer-events: none;
    visibility: hidden;
    transition:
      transform 0.22s ease,
      visibility 0s linear 0.22s;
  }

  .bottom-nav-item {
    flex: 1 1 0;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    min-height: 0;
    padding: 0;
    border: none;
    border-radius: 0;
    background: transparent;
    color: var(--text-soft);
    font-size: 13.5px;
    font-weight: 700;
    line-height: 1;
    text-decoration: none;
    transition:
      color 0.16s ease,
      background-color 0.16s ease,
      transform 0.12s ease;
  }

  .bottom-nav-signup {
    flex: 1.4 1 0;
    display: grid;
    place-items: center;
    border-radius: 0;
    background: var(--brand);
    color: var(--on-brand, var(--page-bg));
    font-size: 15px;
    font-weight: 700;
    text-decoration: none;
  }

  /* Signed out there are only three buttons (owner, 2026-11-19: "unsigned in, the feed dock is
     still huge"): a compact capsule in the middle, not one spanning the screen. */
  .mobile-bottom-nav.guest {
    left: 0;
    right: 0;
    width: fit-content;
    margin: 0 auto;
    background: var(--panel);
  }

  /* Sizes come from min-width, not flex-basis: some browsers (Android Chrome) size a
     fit-content capsule from its items' content and ignore their basis, so ⋯ was pushed
     outside and clipped (owner's Android screenshots, 2026-11-19). */
  .mobile-bottom-nav.guest > * {
    flex: none;
  }

  .mobile-bottom-nav.guest .bottom-nav-item {
    min-width: 56px;
  }

  /* The capsule's round end eats into the last segment: More gets room so ⋯ stays clear. */
  .mobile-bottom-nav.guest .bottom-nav-item:last-child {
    min-width: 66px;
    padding-right: 10px;
  }

  .mobile-bottom-nav.guest .bottom-nav-signup {
    padding: 0 24px;
    font-size: 14.5px;
    white-space: nowrap;
  }

  .bottom-nav-signup:active,
  .bottom-nav-item:active {
    filter: brightness(0.94);
  }

  .bottom-nav-icon {
    position: relative;
    display: grid;
    place-items: center;
    width: 56px;
    height: 34px;
    border-radius: 999px;
    transition: background-color 0.16s ease;
  }

  .bottom-nav-icon :global(.toolbar-icon) {
    width: 23px;
    height: 23px;
  }

  .bottom-nav-create .bottom-nav-icon :global(.toolbar-icon) {
    width: 26px;
    height: 26px;
  }

  .bottom-nav-item.active-link {
    color: var(--brand-strong);
    filter: none;
  }

  .bottom-nav-item.active-link .bottom-nav-icon {
    background: var(--brand-soft);
  }

  /* The selected icon is solid, the rest outlined. + keeps its outline. */
  .bottom-nav-item.active-link:not(.bottom-nav-create) .bottom-nav-icon :global(path) {
    fill: currentColor;
  }

  @media (hover: hover) and (pointer: fine) {
    .bottom-nav-item:hover {
      color: var(--brand-strong);
    }
  }

  .bottom-nav-icon :global(.count-badge) {
    position: absolute;
    top: -4px;
    right: 4px;
  }

  @media (prefers-reduced-motion: reduce) {
    .mobile-bottom-nav,
    .bottom-nav-item {
      transition: none;
    }
  }
</style>
