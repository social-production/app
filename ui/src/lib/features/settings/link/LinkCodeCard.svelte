<script lang="ts">
  import { qrMatrix, qrSvg } from '#lib/components/qr/qr.ts';
  import { LINK_SECONDS, linkPageUrl, spokenCode } from '#lib/domain/linkCode.ts';
  import { t } from '#lib/i18n/index.ts';

  /**
   * A linking code (approved mockup, 2026-12-09): the QR over the three words, and how long
   * it lasts. Scanning the QR and typing the words do the same thing.
   */
  interface Props {
    code: string;
    /** When the code was issued (ms). */
    since: number;
    onExpired: () => void;
  }
  let { code, since, onExpired }: Props = $props();

  const image = $derived(
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
      qrSvg(qrMatrix(linkPageUrl(location.origin, code)), null),
    )}`,
  );
  let now = $state(Date.now());
  const left = $derived(Math.max(0, LINK_SECONDS - Math.floor((now - since) / 1000)));
  const clock = $derived(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);

  $effect(() => {
    const timer = setInterval(() => (now = Date.now()), 1000);
    return () => clearInterval(timer);
  });
  $effect(() => {
    if (left === 0) onExpired();
  });
</script>

<figure class="link-code">
  <img class="link-code-qr" src={image} alt={t('QR code for linking a device')} />
  <figcaption>
    <strong class="link-code-words">{spokenCode(code)}</strong>
    <small>{t('Expires in {time} · works once', { time: clock })}</small>
  </figcaption>
</figure>
