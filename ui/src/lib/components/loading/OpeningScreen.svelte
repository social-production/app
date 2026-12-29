<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import brandIcon from '#lib/assets/brand/app-icon-no-background-full-white.png';

  import { pageHold } from './pageHold.ts';

  import '#lib/components/styles/ux/loading.css';

  /** Owner's fix 3c (option A), without the status line (owner, 2026-12-15): the logo in its
   * green tile, breathing, the name and the dots, laid out exactly like app.html's boot splash
   * so the hand-over doesn't move. After 8 s a note at the bottom says a slow network can take
   * a minute. */

  const hold = pageHold();
  $effect(() => hold());

  let slow = $state(false);
  $effect(() => {
    const timer = setTimeout(() => (slow = true), 8000);
    return () => clearTimeout(timer);
  });
</script>

<div class="opening-screen" role="status">
  <span class="opening-logo"><img alt="" src={brandIcon} /></span>
  <strong>{t('Social Production')}</strong>
  <span class="opening-dots" aria-hidden="true"><i></i><i></i><i></i></span>
  {#if slow}<p class="opening-slow">
      {t('Still connecting. This can take a minute on a slow network.')}
    </p>{/if}
</div>
