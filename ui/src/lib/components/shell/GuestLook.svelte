<script lang="ts">
  import type { ComponentProps } from 'svelte';

  import { t } from '#lib/i18n/index.ts';
  import LanguagePicker from '#lib/components/language/LanguagePicker.svelte';

  import ThemeChoice from './ThemeChoice.svelte';

  /** Signed out on a computer there is no Settings, so light, dark and the language are behind
   * one round button beside "Sign in / Sign up" (owner's drawing, 29 Dec 2026). */
  let { theme, onTheme }: ComponentProps<typeof ThemeChoice> = $props();

  const id = $props.id();
  let panel = $state<HTMLElement>();
  let open = $state(false);
</script>

<div class="guest-look">
  <button
    type="button"
    class="gear-button"
    popovertarget={`${id}-panel`}
    aria-label={t('Light, dark and language')}
    aria-haspopup="dialog"
    aria-expanded={open}
    title={t('Light, dark and language')}
  >
    <svg class="gear-icon" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.9" />
      <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none" />
    </svg>
  </button>
  <div
    id={`${id}-panel`}
    class="float-panel guest-look-panel"
    bind:this={panel}
    popover="auto"
    role="dialog"
    aria-label={t('Light, dark and language')}
    ontoggle={(e) => (open = e.newState === 'open')}
  >
    <ThemeChoice {theme} {onTheme} />
    <div class="float-panel-sep"></div>
    <LanguagePicker onOpen={() => panel?.hidePopover()} />
  </div>
</div>
