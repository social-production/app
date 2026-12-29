<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import brandIcon from '#lib/assets/brand/app-icon-no-background-full-white.png';
  import CountBadge from '#lib/components/icons/CountBadge.svelte';
  import GroupsIcon from '#lib/components/icons/GroupsIcon.svelte';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';

  import GuestLook from './GuestLook.svelte';
  import SvgGlyph from './SvgGlyph.svelte';

  /** Top bar ported from web/src/lib/app/shell/AppShell.svelte; styles live in shell.css. */
  interface Props {
    compact: boolean;
    /** Slid away (web's chrome-collapsed), e.g. while a chat fills the phone screen. */
    collapsed?: boolean;
    signedIn: boolean;
    /** Known to be signed out: Notifications and Messages are left out. */
    guest?: boolean;
    viewerName: string;
    /** Unread notifications for the bell (web's unreadCounts.notifications). */
    notificationCount?: number;
    /** Unread chat messages for the send icon (web's unreadCounts.messages). */
    messageCount?: number;
    /** Rail cards you haven't opened or cleared (web's rightRailActionCount). */
    activityCount?: number;
    leftOpen: boolean;
    rightOpen: boolean;
    isActive: (href: string) => boolean;
    toggleLeft: () => void;
    toggleRight: () => void;
    /** web's map panel toggle (ADR 0085). */
    mapOpen?: boolean;
    toggleMap?: () => void;
    onSearch: (query: string) => void;
    onSignIn: () => void;
    theme: 'system' | 'light' | 'dark';
    onTheme: (theme: 'system' | 'light' | 'dark') => void;
    /** web's isAuthSurface (onboarding): only the brand shows. */
    auth?: boolean;
  }

  let p: Props = $props();

  let query = $state('');

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    p.onSearch(query.trim());
  }
</script>

<header class="topbar" class:topbar-compact={p.compact} class:chrome-collapsed={p.collapsed}>
  <a class="brand" href={resolve('/')} aria-label={t('Social Production home')}>
    <span class="brand-mark"><img alt="" class="brand-icon" src={brandIcon} /></span>
    <span><strong>{t('Social Production')}</strong></span>
  </a>
  {#if !p.auth}
    <div class="panel-controls">
      <button
        aria-label={t('Open channels and communities')}
        title={t('Channels and communities')}
        aria-expanded={p.leftOpen}
        class="panel-toggle"
        data-active={p.leftOpen}
        type="button"
        onclick={p.toggleLeft}
      >
        <GroupsIcon className="panel-toggle-icon groups-icon" />
      </button>
      <button
        aria-label={t('Open map')}
        title={t('Map')}
        aria-expanded={p.mapOpen ?? false}
        class="panel-toggle panel-toggle-map"
        data-active={p.mapOpen ?? false}
        type="button"
        onclick={() => p.toggleMap?.()}
      >
        <SvgGlyph name="map" className="panel-toggle-icon" />
      </button>
      <!-- Detail Pages Cleanup §4: the activity rail is for signed-in people. -->
      {#if !p.guest}
        <button
          aria-label={t('Open activity')}
          title={t('Activity')}
          aria-expanded={p.rightOpen}
          class="panel-toggle panel-toggle-right"
          data-active={p.rightOpen}
          type="button"
          onclick={p.toggleRight}
        >
          <SvgGlyph name="activity" className="panel-toggle-icon" />
          {#if (p.activityCount ?? 0) > 0}
            <span class="panel-toggle-badge">
              <CountBadge count={p.activityCount ?? 0} />
            </span>
          {/if}
        </button>
      {/if}
    </div>

    <div class="toolbar-center">
      <!-- ADR 0103: search is a field you can type in straight away, at every width. -->
      <form class="toolbar-search" role="search" onsubmit={submit}>
        <div class="toolbar-search-wrap">
          <SvgGlyph name="search" className="search-icon" />
          <!-- The field opens the full-screen search (Chats, Search and Reports mockups §3). -->
          <input
            aria-label={t('Search')}
            bind:value={query}
            class="toolbar-search-input"
            enterkeyhint="search"
            placeholder={t('Search')}
            readonly
            type="search"
            onfocus={(event) => {
              event.currentTarget.blur();
              p.onSearch(query);
            }}
          />
        </div>
      </form>
      {#if !p.compact}
        <nav class="primary-nav" aria-label={t('Primary')}>
          <a
            aria-label={t('Home')}
            class:active-link={p.isActive('/')}
            class="nav-link nav-link-icon"
            href={resolve('/')}><ToolbarIcon name="home" /></a
          >
          {#if !p.guest}
            <a
              aria-label={t('Notifications')}
              title={t('Notifications')}
              class:active-link={p.isActive('/notifications')}
              class="nav-link nav-link-icon"
              href={resolve('/notifications')}
              ><ToolbarIcon name="bell" />{#if (p.notificationCount ?? 0) > 0}<CountBadge
                  count={p.notificationCount ?? 0}
                />{/if}</a
            >
            <a
              aria-label={t('Messages')}
              title={t('Messages')}
              class:active-link={p.isActive('/messages')}
              class="nav-link nav-link-icon"
              href={resolve('/messages')}
              ><ToolbarIcon name="send" />{#if (p.messageCount ?? 0) > 0}<CountBadge
                  count={p.messageCount ?? 0}
                />{/if}</a
            >
          {/if}
        </nav>
      {/if}
    </div>

    <nav class="utility-nav" aria-label={t('Utilities')}>
      {#if !p.compact}
        <a
          class:active-link={p.isActive('/network')}
          class="utility-link"
          href={resolve('/network')}>{t('Network')}</a
        >
        {#if p.signedIn}
          <a
            class:active-link={p.isActive('/assets')}
            class="utility-link"
            href={resolve('/assets')}>{t('Commons')}</a
          >
        {/if}
        <a class:active-link={p.isActive('/about')} class="utility-link" href={resolve('/about')}
          >{t('About')}</a
        >
      {/if}
      {#if p.signedIn}
        {#if !p.compact}
          <a
            class:active-link={p.isActive('/profile')}
            class="utility-link"
            href={resolve('/profile')}>{p.viewerName}</a
          >
          <div class="settings-wrap">
            <a
              aria-label={t('Settings')}
              title={t('Settings')}
              class:active-link={p.isActive('/settings')}
              class="gear-button"
              href={resolve('/settings')}
            >
              <SvgGlyph name="gear" className="gear-icon" />
            </a>
          </div>
        {/if}
      {:else if !p.compact}
        <GuestLook theme={p.theme} onTheme={p.onTheme} />
        <button class="utility-link" type="button" onclick={p.onSignIn}
          >{t('Sign in / Sign up')}</button
        >
      {/if}
    </nav>
  {/if}
</header>
