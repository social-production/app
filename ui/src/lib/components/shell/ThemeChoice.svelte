<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import '#lib/components/styles/ux/menus.css';

  /** System, Light or Dark as one joined control (the owner prefers it joined, 29 Dec 2026): in
   * the phone's More menu, and signed out in a computer's top bar. */
  type Theme = 'system' | 'light' | 'dark';
  let { theme, onTheme }: { theme: Theme; onTheme: (theme: Theme) => void } = $props();

  const THEMES: [Theme, string][] = [
    ['system', t('System')],
    ['light', t('Light')],
    ['dark', t('Dark')],
  ];
</script>

<div class="more-panel-theme" role="radiogroup" aria-label={t('Theme')}>
  {#each THEMES as [value, label] (value)}
    <button
      type="button"
      role="radio"
      aria-checked={theme === value}
      class:on={theme === value}
      onclick={() => onTheme(value)}>{t(label)}</button
    >
  {/each}
</div>
