<script lang="ts">
  import { onDestroy, tick, type Snippet } from 'svelte';
  import { swipeStart, swipeStep, type SwipeStart } from '#lib/domain/swipe.ts';
  import { rightToLeft } from '#lib/i18n/index.ts';

  /**
   * Pages that slide sideways (owner, 23 Dec 2026): the calendar's months and weeks. The page
   * follows a finger with its neighbours beside it, then glides on or back when let go.
   * `pane(0)` is the page shown; the neighbours, -1 and 1, are drawn only while it moves.
   */
  interface Props {
    pane: Snippet<[-1 | 0 | 1]>;
    /** Absent where the page can't be moved. */
    onMove?: ((step: number) => void) | undefined;
  }
  let { pane, onMove }: Props = $props();

  /** Space between two pages, so their edges don't touch. */
  const GAP = 12;
  const GLIDE_MS = 240;
  /** Letting go past this much of the width moves on, however slow the drag was. */
  const FAR_ENOUGH = 0.33;
  const toNext = rightToLeft ? 1 : -1;

  let host: HTMLElement;
  let track: HTMLElement;
  let x = $state(0);
  let moving = $state(false);
  let start: SwipeStart | null = null;
  /** The finger is going sideways, so the page follows it; a scroll never gets here. */
  let sideways = false;
  let glide: Animation | null = null;
  let arrived: (() => void) | null = null;

  const width = (): number => host.clientWidth + GAP;
  const still = (): boolean =>
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  /** End a glide where it was going: at its end, or because the next move has begun. */
  function settle(): void {
    const then = arrived;
    arrived = null;
    glide?.cancel();
    glide = null;
    x = 0;
    moving = false;
    then?.();
  }

  function glideTo(to: number, then: (() => void) | null): void {
    arrived = then;
    if (still() || x === to) return settle();
    glide = track.animate(
      [{ transform: `translateX(${x}px)` }, { transform: `translateX(${to}px)` }],
      { duration: GLIDE_MS, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)', fill: 'forwards' },
    );
    glide.onfinish = settle;
  }

  /** Slide to the next page (1) or the one before (-1): the arrows. */
  export async function move(step: 1 | -1): Promise<void> {
    settle();
    moving = true;
    await tick();
    glideTo(toNext * step * width(), () => onMove?.(step));
  }

  function touchStart(e: TouchEvent): void {
    if (!onMove) return;
    settle();
    sideways = false;
    start = e.touches.length === 1 ? swipeStart(e) : null;
  }

  function touchMove(e: TouchEvent): void {
    const p = e.touches[0];
    if (!start || !p) return;
    const dx = p.clientX - start.x;
    if (!sideways) {
      const dy = Math.abs(p.clientY - start.y);
      if (dy > 10 && dy >= Math.abs(dx)) start = null;
      if (Math.abs(dx) < 10 || Math.abs(dx) < 1.5 * dy) return;
      sideways = moving = true;
    }
    x = Math.max(-width(), Math.min(width(), dx));
  }

  function touchEnd(e: TouchEvent): void {
    if (!start || !sideways) {
      start = null;
      return;
    }
    const far = Math.abs(x) > width() * FAR_ENOUGH;
    const step = swipeStep(start, e) || (far ? (x < 0 === toNext < 0 ? 1 : -1) : 0);
    start = null;
    sideways = false;
    glideTo(toNext * step * width(), step ? () => onMove?.(step) : null);
  }

  /** The browser took the touch over (a scroll, a second finger): back to where it was. */
  function touchCancel(): void {
    start = null;
    if (sideways) glideTo(0, null);
    sideways = false;
  }

  onDestroy(() => glide?.cancel());
</script>

<div
  class="cal-pager"
  class:moving
  role="presentation"
  bind:this={host}
  ontouchstart={touchStart}
  ontouchmove={touchMove}
  ontouchend={touchEnd}
  ontouchcancel={touchCancel}
>
  <div
    class="cal-pager-track"
    bind:this={track}
    style:transform={x ? `translateX(${x}px)` : undefined}
  >
    {@render pane(0)}
    {#if moving}
      {#each [-1, 1] as const as side (side)}
        <div
          class="cal-pager-beside"
          inert
          aria-hidden="true"
          style:transform={`translateX(calc(${-toNext * side} * (100% + ${GAP}px)))`}
        >
          {@render pane(side)}
        </div>
      {/each}
    {/if}
  </div>
</div>
