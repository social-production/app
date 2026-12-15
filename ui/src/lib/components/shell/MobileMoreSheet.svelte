<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { ResolvedPathname } from '$app/types';
  import { resolve } from '$app/paths';

  import type { Avatar } from '#lib/domain/people.ts';
  import AvatarBadge from '#lib/components/icons/AvatarBadge.svelte';
  import LanguagePicker from '#lib/components/language/LanguagePicker.svelte';
  import '#lib/components/styles/ux/menus.css';

  /** The phone "More" tab's menu (ADR 0098): a floating panel above the nav capsule with
   * web's MobileMoreSheet links (profile or sign in, Settings, About), the theme and the
   * language (ADR 0114: here so people who aren't signed in can change it too). */
  type Theme = 'system' | 'light' | 'dark';
  const THEMES: [Theme, string][] = [
    ['system', 'System'],
    ['light', 'Light'],
    ['dark', 'Dark'],
  ];

  interface Props {
    open: boolean;
    /** Signed in: the viewer's name and own profile; otherwise "Sign in / Sign up". */
    viewer: { name: string; avatar: Avatar | null; href: ResolvedPathname } | null;
    signInHref: ResolvedPathname;
    settingsHref: ResolvedPathname;
    aboutHref: ResolvedPathname;
    /** More › Network (ADR 0132). */
    networkHref: ResolvedPathname;
    isActive: (href: string) => boolean;
    theme: Theme;
    onTheme: (theme: Theme) => void;
    onClose: () => void;
  }

  let {
    open,
    viewer,
    signInHref,
    settingsHref,
    aboutHref,
    networkHref,
    isActive,
    theme,
    onTheme,
    onClose,
  }: Props = $props();

  $effect(() => {
    const keydown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && open) {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  });
</script>

{#if open}
  <div class="more-panel-root">
    <button
      aria-label={t('Close menu')}
      title={t('Close menu')}
      class="more-panel-backdrop"
      type="button"
      onclick={onClose}
    ></button>

    <div class="more-panel float-panel" role="dialog" aria-modal="true" aria-label={t('More menu')}>
      <!-- eslint-disable svelte/no-navigation-without-resolve -- hrefs arrive resolved (ResolvedPathname) -->
      {#if viewer}
        <a
          class:active-link={isActive(viewer.href)}
          class="more-panel-me"
          href={viewer.href}
          aria-label={viewer.name}
          onclick={onClose}
        >
          <AvatarBadge name={viewer.name} avatar={viewer.avatar} />
          <span class="more-panel-me-copy">
            <strong>{viewer.name}</strong>
            <span>{t('View profile')}</span>
          </span>
        </a>
        <div class="float-panel-sep"></div>
        <a
          class:active-link={isActive(settingsHref)}
          class="float-panel-item"
          href={settingsHref}
          onclick={onClose}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24"
            ><circle
              cx="12"
              cy="12"
              r="3"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
            /><path
              d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9c.3.6.9 1 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linejoin="round"
            /></svg
          >
          <span>{t('Settings')}</span>
        </a>
      {:else}
        <a class="float-panel-item" href={signInHref} onclick={onClose}>
          <svg aria-hidden="true" viewBox="0 0 24 24"
            ><circle
              cx="12"
              cy="8"
              r="3.2"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
            /><path
              d="M6.2 18.5c1.2-2.4 3.2-3.5 5.8-3.5s4.6 1.1 5.8 3.5"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
            /></svg
          >
          <span>{t('Sign in / Sign up')}</span>
        </a>
      {/if}
      <a
        class:active-link={isActive(networkHref)}
        class="float-panel-item"
        href={networkHref}
        onclick={onClose}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24"
          ><circle
            cx="12"
            cy="5.5"
            r="2.2"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
          /><circle
            cx="5.5"
            cy="17.5"
            r="2.2"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
          /><circle
            cx="18.5"
            cy="17.5"
            r="2.2"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
          /><path
            d="M10.9 7.4 6.6 15.6M13.1 7.4l4.3 8.2M7.7 17.5h8.6"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
          /></svg
        >
        <span>{t('Network')}</span>
      </a>
      <a
        class:active-link={isActive(resolve('/assets'))}
        class="float-panel-item"
        href={resolve('/assets')}
        onclick={onClose}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24"
          ><path
            d="M3.5 8 12 3.5 20.5 8v8L12 20.5 3.5 16zM3.5 8 12 12.5 20.5 8M12 12.5v8"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linejoin="round"
          /></svg
        >
        <span>{t('Commons')}</span>
      </a>
      <a
        class:active-link={isActive(aboutHref)}
        class="float-panel-item"
        href={aboutHref}
        onclick={onClose}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24"
          ><circle
            cx="12"
            cy="12"
            r="8"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
          /><path
            d="M12 11v5"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
          /><circle cx="12" cy="8" r="0.9" fill="currentColor" /></svg
        >
        <span>{t('About')}</span>
      </a>
      <LanguagePicker />
      <!-- eslint-enable svelte/no-navigation-without-resolve -->
      <div class="float-panel-sep"></div>
      <div class="more-panel-theme" role="radiogroup" aria-label={t('Theme')}>
        {#each THEMES as [value, label] (value)}
          <button
            type="button"
            role="radio"
            aria-checked={theme === value}
            class:on={theme === value}
            onclick={() => onTheme(value)}>{t(label)}</button
          >
        {/each}
      </div>
    </div>
  </div>
{/if}
