<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { Snippet } from 'svelte';

  import { beforeNavigate } from '$app/navigation';

  import { aboveKeyboard } from '#lib/components/actions/aboveKeyboard.ts';
  import { fitText } from '#lib/components/actions/fitText.ts';
  import { LeaveGuard } from '#lib/components/actions/leaveGuard.svelte.ts';
  import { portal } from '#lib/components/actions/portal.ts';

  import { noteSheet } from '#lib/stores/signInPlace.ts';

  import LeaveDialog from './LeaveDialog.svelte';

  import '#lib/components/styles/sheets.css';

  /**
   * web's OverlaySheet, the base of every popup: a bottom sheet on phones, a centred panel on
   * desktop. The one way out is the round × at the top (on the left on phones, in the right corner
   * on desktop; ADR 0192), so a footer holds only what can be done, with no Cancel. A sheet that is
   * only read has one plain Close there on phones. Leaving with something typed asks first.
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
    /** Whether leaving loses something, when the sheet knows better than its fields do. */
    unsaved?: boolean | undefined;
    /** The sheet has steps: what was typed on another step counts too. */
    steps?: boolean;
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
    unsaved,
    steps = false,
    kicker,
    subtitle,
    headerActions,
    toolbar,
    footer,
    children,
  }: Props = $props();

  let rootEl = $state<HTMLElement>();
  let footerEl = $state<HTMLElement>();
  let closeOnly = $state(true);

  function syncFooter(): void {
    closeOnly = !footerEl?.querySelector('button:not(.sheet-close), a');
  }

  $effect(() => {
    if (!footerEl) return;
    const observer = new MutationObserver(syncFooter);
    observer.observe(footerEl, { childList: true, subtree: true });
    syncFooter();
    return () => observer.disconnect();
  });

  const guard = new LeaveGuard(() => steps);
  const leave = (): void => guard.leave(onClose, unsaved);

  // The phone's own back button would leave the page behind the sheet, and the typing with it.
  beforeNavigate((navigation) => {
    if (!open || navigation.type !== 'popstate' || !(unsaved ?? guard.typed)) return;
    navigation.cancel();
    leave();
  });

  /** Escape closes the layer on top, not every open one. */
  const onTop = (): boolean =>
    [...document.querySelectorAll('.overlay-root, .wizard-backdrop, .confirm-root')].at(-1) ===
    rootEl;

  // What opened it, to open it again after signing in (ADR 0204).
  $effect(() => (open ? noteSheet() : undefined));

  // Lock page scroll while open, keeping the scrollbar's width so nothing shifts.
  $effect(() => {
    if (!open) return;
    const gap = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (gap > 0) document.body.style.paddingRight = `${gap}px`;
    const escape = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' && !e.defaultPrevented && onTop()) {
        e.preventDefault();
        leave();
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
  <div
    bind:this={rootEl}
    class={`overlay-root ${rootClass}`}
    class:elevated
    role="presentation"
    use:portal
    {@attach guard.watch}
    {@attach aboveKeyboard}
  >
    <button
      aria-label={t('Close')}
      title={t('Close')}
      class="overlay-scrim"
      type="button"
      onclick={leave}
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
        <button aria-label={t('Close')} class="sheet-corner" type="button" onclick={leave}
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
        {#if closeOnly}<button class="sheet-close" type="button" onclick={leave}
            >{t('Close')}</button
          >{/if}
        {@render footer?.()}
      </footer>
    </div>
  </div>
{/if}

<LeaveDialog {guard} />
