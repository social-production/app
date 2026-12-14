<script lang="ts">
  import SegmentedChoice from '#lib/components/SegmentedChoice.svelte';
  import { codeComplete, codeInPath, typedCode } from '#lib/domain/linkCode.ts';
  import { t } from '#lib/i18n/index.ts';

  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';

  import QrScan from '../qr/QrScan.svelte';
  import LinkConfirm from './LinkConfirm.svelte';
  import MyLinkCode from './MyLinkCode.svelte';

  /**
   * Link a device, on a signed-in one (approved mockup, 2026-12-09): Scan the other device's
   * code or Enter a code (its three words, for two computers or a camera that won't work),
   * then confirm. My code shows this device's own code, for pairing it from another device.
   */
  interface Props {
    me: string;
    /** A code from the link this page was opened with. */
    initial: string | null;
    showMine: boolean;
  }
  let { me, initial, showMine }: Props = $props();

  type Tab = 'scan' | 'type' | 'mine';
  // svelte-ignore state_referenced_locally
  let tab = $state<Tab>(showMine ? 'mine' : 'scan');
  // svelte-ignore state_referenced_locally
  let code = $state<string | null>(initial);
  let typed = $state('');

  const tabs = [
    { value: 'scan' as const, label: t('Scan') },
    { value: 'type' as const, label: t('Enter a code') },
    { value: 'mine' as const, label: t('My code') },
  ];

  /** A scanned link-device code is confirmed here; any other code opens its page. */
  function scanned(path: string): void {
    const found = codeInPath(path);
    if (found) {
      code = found;
      return;
    }
    // eslint-disable-next-line svelte/no-navigation-without-resolve -- a path from the scanner
    void goto(path);
  }
</script>

<section class="link-panel">
  <h2>{t('Link a device')}</h2>
  {#if code}
    <LinkConfirm
      {me}
      {code}
      onDone={() => void goto(resolve('/settings'))}
      onCancel={() => {
        code = null;
        typed = '';
      }}
    />
  {:else}
    <SegmentedChoice
      value={tab}
      ariaLabel={t('Link a device')}
      options={tabs}
      onChange={(v) => (tab = v)}
    />
    {#if tab === 'scan'}
      <QrScan
        {me}
        onGo={scanned}
        hint={{
          title: t('Point at the code on the other device'),
          text: t('It shows on its log-in screen under Link with a signed-in device.'),
        }}
      />
    {:else if tab === 'type'}
      <form
        class="link-type"
        onsubmit={(e) => {
          e.preventDefault();
          if (codeComplete(typed)) code = typedCode(typed);
        }}
      >
        <label for="link-words">{t('The three words on the other device')}</label>
        <input
          id="link-words"
          bind:value={typed}
          autocomplete="off"
          autocapitalize="none"
          spellcheck="false"
          placeholder={t('fern otter lamp')}
        />
        <div class="sheet-actions">
          <button class="sheet-submit" type="submit" disabled={!codeComplete(typed)}>
            {t('Continue')}
          </button>
        </div>
      </form>
    {:else}
      <MyLinkCode {me} />
    {/if}
  {/if}
</section>
