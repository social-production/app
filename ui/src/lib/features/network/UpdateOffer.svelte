<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { explain } from '#lib/services/errors.ts';
  import { checkUpdate, installUpdate, updatesByDownload } from '#lib/services/network.ts';
  import '#lib/components/styles/ux/passkeysheet.css';

  /**
   * The installed app says when a newer one is out (ADR 0177), as it opens and when you come back
   * to it. "Not now" holds for that version for a day. A browser is always the newest version, and
   * the app stores update theirs.
   */
  const KEY = 'sp-update-later';
  const DAY_MS = 24 * 3_600_000;
  const CHECK_MS = 3_600_000;

  let version = $state('');
  let busy = $state(false);
  let error = $state('');
  let checkedAt = 0;

  function putOff(found: string): boolean {
    try {
      const later = JSON.parse(localStorage.getItem(KEY) ?? 'null') as {
        version: string;
        at: number;
      } | null;
      return later?.version === found && Date.now() - later.at < DAY_MS;
    } catch {
      return false;
    }
  }

  async function check(): Promise<void> {
    if (document.visibilityState !== 'visible' || Date.now() - checkedAt < CHECK_MS) return;
    checkedAt = Date.now();
    const found = (await checkUpdate())?.available;
    if (found && !putOff(found)) version = found;
  }

  $effect(() => {
    void check();
    const again = (): void => void check();
    document.addEventListener('visibilitychange', again);
    return () => document.removeEventListener('visibilitychange', again);
  });

  function later(): void {
    try {
      localStorage.setItem(KEY, JSON.stringify({ version, at: Date.now() }));
    } catch {
      // It asks again the next time the app opens.
    }
    version = '';
  }

  async function update(): Promise<void> {
    busy = true;
    error = '';
    try {
      await installUpdate();
      version = ''; // Android: its download is under way.
    } catch (e) {
      error = explain(e);
    } finally {
      busy = false;
    }
  }
</script>

<OverlaySheet
  open={version !== ''}
  title={t('A new version is ready')}
  labelledById="update-offer-title"
  rootClass="passkey-sheet"
  onClose={later}
>
  {#snippet kicker()}
    <span class="passkey-badge" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
        <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14" />
      </svg>
    </span>
  {/snippet}
  <p class="passkey-lead">
    {updatesByDownload()
      ? t('Your phone downloads it and asks you to confirm.')
      : t('The app restarts to finish.')}
  </p>
  {#if error}<p class="passkey-lead" role="alert">{error}</p>{/if}
  {#snippet footer()}
    <div class="sheet-actions">
      <button class="sheet-submit" type="button" onclick={() => void update()} disabled={busy}
        >{busy ? t('Updating…') : t('Update [the app]')}</button
      >
    </div>
  {/snippet}
</OverlaySheet>
