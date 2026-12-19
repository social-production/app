<script lang="ts">
  import { t } from '#lib/i18n/index.ts';

  /** "Show what's on near me" as the mockup draws it: a quiet label, a small switch, and a
   * button for its settings (how far, what, your channels and communities). */
  interface Props {
    on: boolean;
    onToggle: () => void;
    onSettings: () => void;
  }

  let { on, onToggle, onSettings }: Props = $props();
</script>

<div class="cal-near">
  <button type="button" class="cal-near-switch" role="switch" aria-checked={on} onclick={onToggle}>
    <span>{t('What’s on near me')}</span>
    <i class="cal-switch" class:on aria-hidden="true"><b></b></i>
  </button>
  <button
    type="button"
    class="cal-near-settings"
    aria-label={t('Near me settings')}
    onclick={onSettings}
  >
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"
      ><path
        d="M4 7h10M18 7h2M4 17h4M12 17h8"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
      /><circle cx="16" cy="7" r="2" fill="none" stroke="currentColor" stroke-width="1.8" /><circle
        cx="10"
        cy="17"
        r="2"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
      /></svg
    >
  </button>
</div>
