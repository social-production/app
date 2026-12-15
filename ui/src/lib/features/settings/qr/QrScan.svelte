<script lang="ts">
  import { scanTarget, type ScanTarget } from '#lib/domain/scanLink.ts';
  import { t } from '#lib/i18n/index.ts';

  import Scanned from './Scanned.svelte';
  import '#lib/components/styles/ux/qrscan.css';
  import { readPhoto, startCamera, type Camera, type CameraProblem } from './scanner.ts';

  /**
   * Scan tab (Profile QR mockup board 3): the back camera inside a frame, a torch and From
   * photo. A profile's code shows who it is; any other page's code in the app, such as a
   * project's from its Links tab, opens that page at once.
   */
  interface Props {
    me: string;
    onGo: (path: string) => void;
    /** What to point at, when it isn't any Social Production code (linking a device). */
    hint?: { title: string; text: string } | undefined;
  }
  let { me, onGo, hint }: Props = $props();

  /** The app's public site, where codes made on the desktop app or elsewhere also point. */
  const HOMES = ['https://ui-production-333c.up.railway.app'];

  let video = $state<HTMLVideoElement>();
  let photo = $state<HTMLInputElement>();
  let camera = $state<Camera | null>(null);
  let problem = $state<CameraProblem | 'unread' | null>(null);
  let found = $state<Exclude<ScanTarget, { kind: 'page' }> | null>(null);
  let torchOn = $state(false);
  let round = $state(0);

  function read(text: string): void {
    const target = scanTarget(text, location.origin, HOMES);
    camera?.stop();
    camera = null;
    if (target.kind === 'page') onGo(target.path);
    else found = target;
  }

  $effect(() => {
    void round;
    const el = video;
    if (!el) return;
    let cam: Camera | null = null;
    let gone = false;
    void startCamera(el, read).then((r) => {
      if (typeof r === 'string') problem = r;
      else if (gone) r.stop();
      else camera = cam = r;
    });
    return () => {
      gone = true;
      cam?.stop();
    };
  });

  function again(): void {
    found = null;
    problem = null;
    torchOn = false;
    round += 1;
  }

  async function toggleTorch(): Promise<void> {
    if (!camera?.torch) return;
    torchOn = !torchOn;
    await camera.torch(torchOn).catch(() => (torchOn = false));
  }

  async function pickPhoto(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const text = await readPhoto(file);
    if (text) read(text);
    else problem = 'unread';
  }

  const PROBLEMS: Record<CameraProblem | 'unread', string> = {
    refused:
      "Camera access was refused. Allow it in your browser's settings, or read a code from a photo.",
    missing: 'No camera here. Read a code from a photo instead.',
    failed: "The camera didn't start. Try again, or read a code from a photo.",
    unread: 'No QR code was found in that photo.',
  };
</script>

<div class="qr-scan">
  <video bind:this={video} class="qr-scan-video" playsinline muted></video>
  <div class="qr-scan-frame" aria-hidden="true">
    <span class="tl"></span><span class="tr"></span><span class="bl"></span><span class="br"></span>
    {#if camera && !found}<span class="qr-scan-line"></span>{/if}
  </div>
  {#if camera?.torch && !found}
    <button
      class="qr-round qr-scan-torch"
      type="button"
      aria-pressed={torchOn}
      aria-label={t('Torch')}
      onclick={() => void toggleTorch()}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"
        ><path d="M8 3h8l-1 6H9zM9 9l1 12h4l1-12" /></svg
      >
    </button>
  {/if}
  {#if !found}
    <p class="qr-scan-hint" role="status">
      {#if problem}{t(PROBLEMS[problem])}{:else if hint}{hint.title}<small>{hint.text}</small
        >{:else}{t('Point at a Social Production code')}<small
          >{t("A profile, project, event or channel opens when it's read.")}</small
        >{/if}
    </p>
    <div class="qr-scan-tools">
      <button class="qr-scan-tool" type="button" onclick={() => photo?.click()}>
        <span
          ><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"
            ><rect x="4" y="5" width="16" height="14" rx="2" /><circle
              cx="9"
              cy="10"
              r="1.5"
            /><path d="m20 16-5-5-8 8" /></svg
          ></span
        >{t('From photo')}
      </button>
      {#if problem && problem !== 'missing'}
        <button class="qr-scan-tool" type="button" onclick={again}>
          <span
            ><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"
              ><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5" /></svg
            ></span
          >{t('Try again')}
        </button>
      {/if}
    </div>
    <input bind:this={photo} class="sr-only" type="file" accept="image/*" onchange={pickPhoto} />
  {:else if found.kind === 'profile'}
    <Scanned
      agent={found.agent}
      {me}
      onOpen={() => found?.kind === 'profile' && onGo(found.path)}
      onAgain={again}
    />
  {:else}
    <section class="qr-found" aria-live="polite">
      <span class="qr-found-kicker">{t('Scanned')}</span>
      {#if found.kind === 'link'}
        <p class="qr-found-note">{t('This code links outside Social Production.')}</p>
        <p class="qr-found-text">{found.url}</p>
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- external link -->
        <a class="qr-found-open" href={found.url} target="_blank" rel="noopener noreferrer"
          >{t('Open link')}</a
        >
      {:else}
        <p class="qr-found-text">{found.text}</p>
      {/if}
      <button class="qr-found-again" type="button" onclick={again}>{t('Scan another')}</button>
    </section>
  {/if}
</div>
