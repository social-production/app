<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';

  import '#lib/components/styles/ux/safetypages.css';

  /** The two ticks before joining, or before the first log-in on a device: 18 or older (the first
   * release, owner, 24 Dec 2026) and the community agreement (ADR 0133). Both stay on the device. */
  let { onReady }: { onReady: (ready: boolean) => void } = $props();

  let adult = $state(false);
  let agreed = $state(false);
  $effect(() => {
    onReady(adult && agreed);
  });
</script>

<label class="agree-box">
  <input type="checkbox" bind:checked={adult} />
  <span>{t('I am 18 or older')}</span>
</label>
<label class="agree-box">
  <input type="checkbox" bind:checked={agreed} />
  <span>{t('I agree to the community agreement')}</span>
</label>
<!-- A new tab, so that a half-made account isn't lost. -->
<p class="join-links">
  <a href={resolve('/privacy')} target="_blank">{t('Privacy policy')}</a>
  <a href={resolve('/child-safety')} target="_blank">{t('Child safety rules')}</a>
</p>
