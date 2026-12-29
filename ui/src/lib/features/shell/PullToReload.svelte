<script lang="ts">
  import { page } from '$app/state';

  import { follow, pullsToReload, READY, ready } from '#lib/domain/pullToReload.ts';
  import { t } from '#lib/i18n/index.ts';

  import { pullGesture } from './pullGesture.ts';

  /** Pull down at the top of a page to load it again (owner's drawing 7, 29 Dec 2026; ADR 0206):
   * a round arrow comes down with the page, turns green when letting go reloads, then spins. */
  let { reload }: { reload: () => Promise<void> } = $props();

  let way = $state(0);
  let busy = $state(false);
  const on = $derived(pullsToReload(page.url.pathname));
  const look = $derived(busy ? 'busy' : ready(way) ? 'ready' : 'starting');
  // The page rests a little lower while it loads.
  const down = $derived(busy ? 62 : follow(way));

  async function run(): Promise<void> {
    busy = true;
    try {
      await reload();
    } finally {
      busy = false;
    }
  }

  $effect(() => {
    if (!on) return;
    // The browser's own pull would load the whole app again, on top of this.
    const root = document.documentElement;
    root.classList.add('pulls');
    const stop = pullGesture({
      busy: () => busy,
      moved: (dy) => (way = dy),
      released: (dy) => {
        way = 0;
        if (ready(dy)) void run();
      },
    });
    return () => {
      root.classList.remove('pulls');
      stop();
      way = 0;
    };
  });

  // `top`, not a transform: that would take the bars fixed over the page along.
  $effect(() => {
    const frame = document.querySelector<HTMLElement>('.main-frame');
    if (!frame || down === 0) return;
    frame.style.top = `${down}px`;
    return () => void (frame.style.top = '');
  });
</script>

{#if down > 0}
  <div
    class={`pull-disc ${look}`}
    style={`--down: ${busy ? 14 : Math.round((down * 22) / 74)}px; --turn: ${Math.round((way / READY) * 270 - 270)}deg`}
    aria-hidden="true"
  >
    <svg viewBox="0 0 24 24">
      {#if busy}
        <circle cx="12" cy="12" r="8" stroke-opacity=".22" /><path d="M12 4a8 8 0 0 1 8 8" />
      {:else}
        <path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4" /><path d="M19.8 3.2v4.3h-4.3" />
      {/if}
    </svg>
  </div>
{/if}
<span class="said" role="status">{busy ? t('Loading…') : ''}</span>

<style>
  :global(html.pulls),
  :global(html.pulls body),
  :global(html.pulls .main-content) {
    overscroll-behavior-y: none;
  }
  .said {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .pull-disc {
    position: fixed;
    z-index: calc(var(--z-topbar) - 1);
    top: calc(52px + var(--shell-safe-top, 0px));
    left: 50%;
    display: grid;
    place-items: center;
    width: 42px;
    height: 42px;
    margin-left: -21px;
    border: 1px solid var(--float-border);
    border-radius: 50%;
    background: var(--panel);
    box-shadow: var(--float-shadow);
    color: var(--text-soft);
    transform: translateY(var(--down));
    pointer-events: none;
  }
  .starting {
    opacity: 0.75;
  }
  .ready {
    border-color: var(--brand);
    background: var(--brand);
    color: var(--on-brand);
  }
  .busy {
    color: var(--brand-strong);
  }
  svg {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .starting svg {
    transform: rotate(var(--turn));
  }
  .busy svg {
    animation: pull-spin 0.8s linear infinite;
  }
  @keyframes pull-spin {
    to {
      transform: rotate(1turn);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .busy svg {
      animation-duration: 3s;
    }
  }
</style>
