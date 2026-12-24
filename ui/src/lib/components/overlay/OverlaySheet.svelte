<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { Snippet } from 'svelte';

  import { fitText } from '#lib/components/actions/fitText.ts';
  import { portal } from '#lib/components/actions/portal.ts';

  import '#lib/components/styles/sheets.css';

  /**
   * web's OverlaySheet, the base of every popup: a bottom sheet on phones, a centred panel
   * on desktop. On phones Close is the footer × (a "Close" bar when there are no actions); on
   * desktop it is a round × in the top right corner, and a plain "Close" beside the actions
   * (approved drawing "Popups made for a mouse", 24 Dec 2026; ux/desktopsheets.css). A footer
   * "Cancel" button is hidden as a duplicate of it.
   */
  interface Props {
    open: boolean;
    title: string;
    labelledById?: string;
    wide?: boolean;
    /** web's activity sheet (wider body, its own close) and elevated layer (above a sheet). */
    activity?: boolean;
    elevated?: boolean;
    /** Extra class on the root, so a sheet's own ported styles can scope under it. */
    rootClass?: string;
    onClose: () => void;
    /** A line above the title (the vote sheet's kind line, owner 2026-11-18). */
    kicker?: Snippet;
    subtitle?: Snippet;
    /** web's header-actions slot (e.g. the event members sheet's Invite +). */
    headerActions?: Snippet | undefined;
    toolbar?: Snippet;
    footer?: Snippet | undefined;
    children: Snippet;
  }

  let {
    open,
    title,
    labelledById = 'overlay-sheet-title',
    wide = false,
    activity = false,
    elevated = false,
    rootClass = '',
    onClose,
    kicker,
    subtitle,
    headerActions,
    toolbar,
    footer,
    children,
  }: Props = $props();

  let footerEl = $state<HTMLElement>();
  let closeOnly = $state(true);

  const isCancel = (el: Element): boolean =>
    (el.textContent ?? '').replace(/\s+/g, ' ').trim().toLowerCase() === 'cancel';

  function syncFooter(): void {
    if (!footerEl) return;
    const controls = [...footerEl.querySelectorAll('button:not(.sheet-close), a')];
    for (const el of controls)
      el.classList.toggle(
        'sheet-dismiss-duplicate',
        el instanceof HTMLButtonElement && isCancel(el),
      );
    closeOnly = controls.every((el) => el.classList.contains('sheet-dismiss-duplicate'));
  }

  $effect(() => {
    if (!footerEl) return;
    const observer = new MutationObserver(syncFooter);
    // Text changes too: wizards relabel "Cancel" to "Back" in place.
    observer.observe(footerEl, { childList: true, subtree: true, characterData: true });
    syncFooter();
    return () => observer.disconnect();
  });

  // Lock page scroll while open, keeping the scrollbar's width so nothing shifts.
  $effect(() => {
    if (!open) return;
    const gap = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (gap > 0) document.body.style.paddingRight = `${gap}px`;
    const escape = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', escape);
    return () => {
      document.body.style.overflow = '';
      document.body.style.paddingRight = '';
      window.removeEventListener('keydown', escape);
    };
  });
</script>

{#if open}
  <div class={`overlay-root ${rootClass}`} class:elevated role="presentation" use:portal>
    <button
      aria-label={t('Close')}
      title={t('Close')}
      class="overlay-scrim"
      type="button"
      onclick={onClose}
    ></button>
    <div
      aria-labelledby={labelledById}
      aria-modal="true"
      class="overlay-sheet has-footer"
      class:has-toolbar={!!toolbar}
      class:wide
      class:activity
      role="dialog"
    >
      <header class="overlay-header">
        <div class="overlay-header-copy">
          {@render kicker?.()}
          {#if kicker}
            <!-- A vote's headline wraps instead of shrinking to one line. -->
            <h2 id={labelledById}>{title}</h2>
          {:else}
            <h2 id={labelledById} use:fitText={{ min: 13, text: title }}>{title}</h2>
          {/if}
          {@render subtitle?.()}
        </div>
        {#if headerActions}<div class="overlay-header-actions">{@render headerActions()}</div>{/if}
        <button aria-label={t('Close')} class="sheet-corner" type="button" onclick={onClose}
          ><span aria-hidden="true">×</span></button
        >
      </header>
      {#if toolbar}<div class="overlay-toolbar">{@render toolbar()}</div>{/if}
      <div class="overlay-body">{@render children()}</div>
      <footer
        bind:this={footerEl}
        class="overlay-footer inline-close"
        class:has-actions={!!footer}
        class:close-only={closeOnly}
      >
        <button
          aria-label={t('Close')}
          class="overlay-close sheet-close"
          type="button"
          onclick={onClose}
          ><span class="close-mark">×</span>{#if closeOnly}<span class="close-label"
              >{t('Close')}</span
            >{:else}<span class="close-word">{t('Close')}</span>{/if}</button
        >
        {@render footer?.()}
      </footer>
    </div>
  </div>
{/if}
