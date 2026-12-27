<script lang="ts">
  import { copyLink } from '#lib/components/copyLink.ts';
  import { saveFile } from '#lib/components/qr/saveFile.ts';
  import type { Avatar } from '#lib/domain/people.ts';
  import { t } from '#lib/i18n/index.ts';

  import { codeBlob, profileCode, type ProfileCode } from './profileCode.ts';

  /** My code tab: your sticker, Save image and Share (Profile QR mockup board 2). */
  let { me, name, avatar }: { me: string; name: string; avatar: Avatar | null } = $props();

  let code = $state<ProfileCode | null>(null);
  let preview = $state('');
  let error = $state('');
  let busy = $state(false);

  $effect(() => {
    void profileCode(me, name, avatar).then(
      (c) => {
        code = c;
        preview = c.canvas.toDataURL('image/png');
      },
      () => (error = t('Your code could not be drawn.')),
    );
  });

  async function save(): Promise<void> {
    if (!code || busy) return;
    busy = true;
    error = '';
    try {
      await saveFile(await codeBlob(code.canvas), `${name || 'profile'}-qr.png`);
    } catch {
      error = t('The image could not be saved. Try again.');
    } finally {
      busy = false;
    }
  }

  async function share(): Promise<void> {
    if (!code) return;
    if (navigator.share) {
      await navigator.share({ title: name, url: code.url }).catch(() => {});
      return;
    }
    error = (await copyLink(code.url)) ? t('Link copied.') : t('Copy failed');
  }
</script>

<div class="qr-mine">
  <div class="qr-mine-card">
    {#if preview}
      <img src={preview} alt={t("QR code for {name}'s profile", { name })} />
    {:else}
      <span class="qr-mine-wait">{error || t('Drawing your code…')}</span>
    {/if}
  </div>
  <p class="qr-mine-hint">
    {t(
      'Anyone with a phone camera can scan it. Without the app, it opens your profile on the website.',
    )}
  </p>
  {#if error && preview}<p class="qr-mine-error" role="status">{error}</p>{/if}
  <div class="qr-mine-acts">
    <button type="button" disabled={!code || busy} onclick={() => void save()}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"
        ><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg
      >{busy ? t('Saving…') : t('Save image')}
    </button>
    <button class="primary" type="button" disabled={!code} onclick={() => void share()}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"
        ><path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6" /></svg
      >{t('Share')}
    </button>
  </div>
</div>
