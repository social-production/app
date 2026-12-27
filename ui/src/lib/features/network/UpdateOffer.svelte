<script lang="ts">
  import { page } from '$app/state';
  import { t } from '#lib/i18n/index.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { explain } from '#lib/services/errors.ts';
  import { checkUpdate, installUpdate, updatesByDownload } from '#lib/services/network.ts';
  import '#lib/components/styles/ux/passkeysheet.css';
  import '#lib/components/styles/ux/updatecard.css';

  /**
   * The installed app says when a newer one is out (ADR 0177), as it opens and when you come back
   * to it. "Not now" holds for that version for a day. A browser is always the newest version, and
   * the app stores update theirs. While you sign up or log in it waits: it would cover the 24 words,
   * and updating halfway loses what you did.
   */
  const KEY = 'sp-update-later';
  const DAY_MS = 24 * 3_600_000;
  const CHECK_MS = 3_600_000;

  let version = $state('');
  const joining = $derived(page.url.pathname === '/onboarding');
  const offered = $derived(version !== '' && !joining);
  let busy = $state(false);
  let error = $state('');
  let checkedAt = 0;
  // A computer gets a card in the corner; a phone, a sheet like its other questions.
  let wide = $state(false);
  $effect(() => {
    const media = matchMedia('(min-width: 720px)');
    const apply = (): void => void (wide = media.matches);
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  });
  const how = $derived(
    updatesByDownload()
      ? t('Your phone downloads it and asks you to confirm.')
      : t('The app restarts to finish.'),
  );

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

{#snippet arrow()}
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
    <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14" />
  </svg>
{/snippet}

{#if offered && wide}
  <section class="update-card" aria-labelledby="update-offer-title">
    <span class="badge">{@render arrow()}</span>
    <h2 id="update-offer-title">{t('A new version is ready')}</h2>
    <p role={error ? 'alert' : undefined}>{error || how}</p>
    <div class="actions">
      <button type="button" onclick={later} disabled={busy}>{t('Not now')}</button>
      <button class="go" type="button" onclick={() => void update()} disabled={busy}
        >{busy ? t('Updating…') : t('Update [app]')}</button
      >
    </div>
  </section>
{/if}

<OverlaySheet
  open={offered && !wide}
  title={t('A new version is ready')}
  labelledById="update-offer-title"
  rootClass="passkey-sheet"
  onClose={later}
>
  {#snippet kicker()}<span class="passkey-badge">{@render arrow()}</span>{/snippet}
  <p class="passkey-lead">{how}</p>
  {#if error}<p class="passkey-lead" role="alert">{error}</p>{/if}
  {#snippet footer()}
    <div class="sheet-actions">
      <button class="sheet-submit" type="button" onclick={() => void update()} disabled={busy}
        >{busy ? t('Updating…') : t('Update [app]')}</button
      >
    </div>
  {/snippet}
</OverlaySheet>
