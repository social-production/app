<script lang="ts">
  import type { Avatar } from '#lib/domain/people.ts';
  import { t } from '#lib/i18n/index.ts';

  import { goto } from '$app/navigation';
  import { untrack } from 'svelte';

  import MyCode from './MyCode.svelte';
  import QrScan from './QrScan.svelte';

  import '#lib/components/styles/ux/qrscan.css';

  /**
   * My QR code and Scan in one full-screen panel with two tabs (Profile QR mockup, owner
   * 2026-12-01). Settings › Profile opens it on either tab.
   */
  interface Props {
    start: 'mine' | 'scan';
    me: string;
    name: string;
    avatar: Avatar | null;
    onClose: () => void;
  }
  let { start, me, name, avatar, onClose }: Props = $props();
  let tab = $state(untrack(() => start));

  let panel = $state<HTMLDivElement>();

  $effect(() => {
    panel?.focus();
    const key = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  function go(path: string): void {
    onClose();
    // eslint-disable-next-line svelte/no-navigation-without-resolve -- a path read from one of the app's own links
    void goto(path);
  }
</script>

<div
  bind:this={panel}
  class="qr-panel"
  class:scan={tab === 'scan'}
  role="dialog"
  aria-modal="true"
  aria-label={tab === 'scan' ? t('Scan a QR code') : t('My QR code')}
  tabindex="-1"
>
  <div class="qr-panel-bar">
    <button class="qr-round" type="button" aria-label={t('Close')} onclick={onClose}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"
        ><path d="M6 6l12 12M18 6 6 18" /></svg
      >
    </button>
    <span class="qr-panel-title">{tab === 'scan' ? t('Scan a QR code') : t('My QR code')}</span>
    <span class="qr-panel-gap" aria-hidden="true"></span>
  </div>
  <div class="qr-panel-body">
    {#if tab === 'scan'}
      <QrScan {me} onGo={go} />
    {:else}
      <MyCode {me} {name} {avatar} />
    {/if}
  </div>
  <div class="qr-tabs" role="tablist" aria-label={t('QR code')}>
    <button type="button" role="tab" aria-selected={tab === 'mine'} onclick={() => (tab = 'mine')}
      >{t('My code')}</button
    >
    <button type="button" role="tab" aria-selected={tab === 'scan'} onclick={() => (tab = 'scan')}
      >{t('Scan')}</button
    >
  </div>
</div>
