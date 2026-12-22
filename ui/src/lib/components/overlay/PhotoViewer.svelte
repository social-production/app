<script lang="ts">
  import { rightToLeft, t } from '#lib/i18n/index.ts';
  import type { Snippet } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { fly } from 'svelte/transition';

  import { portal } from '#lib/components/actions/portal.ts';

  import { ZoomPan } from './zoomPan.svelte.ts';

  import '#lib/components/styles/photo-viewer.css';
  import '#lib/components/styles/ux/photos.css';
  import '#lib/components/styles/ux/photo-strip.css';

  /** web's components/shared/PhotoViewer: a full-screen photo, wheel or pinch to zoom, drag
   * to pan, Escape or × to close. With several photos (a post's, Profiles and Comments
   * mockups §5) it counts them and swipes or arrows between them; double-tap zooms, a swipe
   * down closes, and `footer` sits along the bottom. Stepping slides the photos across, the
   * photo following your finger first, and `thumbs` adds a strip to jump along (post photos
   * mockup option A, owner 2026-12-03). */
  interface Props {
    url: string | null;
    alt?: string;
    onClose: () => void;
    /** This photo's place among `count` (from 0). */
    index?: number;
    count?: number;
    onStep?: ((delta: number) => void) | undefined;
    footer?: Snippet | undefined;
    /** Each photo's small picture (null until it loads), for the strip along the bottom. */
    thumbs?: (string | null)[] | undefined;
    /** A profile photo: a circle, as on the profile. */
    round?: boolean;
  }

  let {
    url,
    alt = t('Photo'),
    onClose,
    index = 0,
    count = 1,
    onStep,
    footer,
    thumbs,
    round = false,
  }: Props = $props();
  const strip = $derived(!!thumbs && count > 1);
  /** Each photo's size on screen: as big as the room allows (small profile pictures and
   * project pictures used to sit tiny in the middle), at most 4x so they don't blur. */
  let fits = $state<Record<string, { w: number; h: number }>>({});

  function size(img: HTMLImageElement | undefined): void {
    if (!img || !url || !img.naturalWidth) return;
    const room = { w: innerWidth - 32, h: innerHeight - (strip ? 206 : 112) };
    const [w, h] = round
      ? [
          Math.min(img.naturalWidth, img.naturalHeight),
          Math.min(img.naturalWidth, img.naturalHeight),
        ]
      : [img.naturalWidth, img.naturalHeight];
    const k = Math.min(room.w / w, room.h / h, 4);
    fits[url] = { w: Math.round(w * k), h: Math.round(h * k) };
  }
  let swipe: { x: number; y: number } | null = null;
  /** How far a finger has dragged the photo sideways; the slide takes over on release. */
  let drag = $state(0);
  /** +1 when moving to a later photo, -1 to an earlier one: which side each slides to. */
  let direction = $state(1);
  const still =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slide = (side: number) => ({
    x: side * (typeof innerWidth === 'number' ? innerWidth : 400),
    duration: still ? 0 : 420,
    opacity: 0.4,
    easing: cubicOut,
  });

  function step(delta: number): void {
    const next = index + delta;
    if (!onStep || next < 0 || next >= count) return;
    view.reset();
    direction = Math.sign(delta) || 1;
    onStep(delta);
  }

  function follow(event: TouchEvent): void {
    const [only] = event.touches;
    if (!swipe || !only || count < 2) return;
    const dx = only.clientX - swipe.x;
    if (Math.abs(dx) > Math.abs(only.clientY - swipe.y)) drag = dx;
  }

  /** The thumbnail strip scrolls sideways on its own; a drag there is not a swipe. */
  const inStrip = (event: Event): boolean =>
    (event.target as Element | null)?.closest?.('.photo-strip') != null;

  function touchStart(event: TouchEvent): void {
    if (inStrip(event)) return;
    view.touchStart(event);
    const [only] = event.touches;
    swipe =
      event.touches.length === 1 && only && view.scale <= 1
        ? { x: only.clientX, y: only.clientY }
        : null;
  }

  function touchEnd(event: TouchEvent): void {
    view.touchEnd(event);
    const end = event.changedTouches[0];
    if (!swipe || !end || view.scale > 1) return;
    const [dx, dy] = [end.clientX - swipe.x, end.clientY - swipe.y];
    swipe = null;
    drag = 0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 !== rightToLeft ? 1 : -1);
    else if (dy > 90) close();
  }

  function zoomToggle(): void {
    if (view.scale > 1) view.reset();
    else view.scale = 2;
  }

  /** Tap the photo or the dark around it to hide everything but the photo; tap again to bring
   * it back (owner, 2026-12-14). A tap waits a moment so a double-tap can zoom instead. */
  let bare = $state(false);
  let tapTimer: ReturnType<typeof setTimeout> | undefined;
  let pressed: { x: number; y: number } | null = null;

  function press(event: PointerEvent): void {
    pressed = { x: event.clientX, y: event.clientY };
  }

  function tap(event: MouseEvent): void {
    const moved = pressed
      ? Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > 8
      : false;
    if (moved) return;
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => (bare = !bare), 250);
  }

  function doubleTap(): void {
    clearTimeout(tapTimer);
    zoomToggle();
  }

  const view = new ZoomPan();
  let image = $state<HTMLImageElement>();

  $effect(() => {
    view.image = image ?? null;
  });

  // The page behind stays put while the viewer is open.
  $effect(() => {
    if (!url) return;
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = 'hidden';
    return () => {
      html.style.overflow = before;
    };
  });

  function close(): void {
    clearTimeout(tapTimer);
    bare = false;
    view.reset();
    onClose();
  }

  function keydown(event: KeyboardEvent): void {
    if (url && event.key === 'Escape') {
      event.preventDefault();
      close();
    }
    if (url && event.key === 'ArrowRight') step(rightToLeft ? -1 : 1);
    if (url && event.key === 'ArrowLeft') step(rightToLeft ? 1 : -1);
  }

  // Svelte 5 attaches wheel and touchmove passively; zooming needs preventDefault.
  function gestures(node: HTMLElement): { destroy: () => void } {
    const wheel = (e: WheelEvent): void => view.wheel(e);
    // A swipe anywhere on the viewer, not just on the photo, steps or closes; and nothing
    // behind it scrolls (owner, 2026-12-18).
    const move = (e: TouchEvent): void => {
      if (inStrip(e)) return;
      if (e.cancelable) e.preventDefault();
      view.touchMove(e);
      follow(e);
    };
    node.addEventListener('wheel', wheel, { passive: false });
    node.addEventListener('touchmove', move, { passive: false });
    return {
      destroy: () => {
        node.removeEventListener('wheel', wheel);
        node.removeEventListener('touchmove', move);
      },
    };
  }
</script>

<svelte:window onkeydown={keydown} onresize={() => size(image)} />

{#if url}
  <div
    class="photo-viewer"
    class:bare
    role="presentation"
    use:portal
    use:gestures
    ontouchstart={touchStart}
    ontouchend={touchEnd}
    ontouchcancel={touchEnd}
  >
    <button
      class="scrim"
      type="button"
      aria-label={bare ? t('Show photo details') : t('Hide photo details')}
      onpointerdown={press}
      onclick={tap}
    ></button>
    <div
      aria-label={alt}
      aria-modal="true"
      class="frame"
      class:has-strip={strip}
      role="dialog"
      tabindex="-1"
      onpointerdown={(e) => (press(e), view.pointerDown(e))}
      onpointermove={(e) => view.pointerMove(e)}
      onpointerup={() => view.pointerUp()}
      onpointercancel={() => view.pointerUp()}
    >
      {#key url}
        <!-- Tapping the photo hides the controls; the keyboard's way is the scrim button. -->
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
        <img
          bind:this={image}
          {alt}
          src={url}
          class:dragging={drag !== 0}
          class:zoomed={view.scale !== 1}
          class:round
          style:width={fits[url] ? `${fits[url].w}px` : null}
          style:height={fits[url] ? `${fits[url].h}px` : null}
          style={`transform: translate(${view.x + drag}px, ${view.y}px) scale(${view.scale})`}
          onload={(e) => size(e.currentTarget as HTMLImageElement)}
          onclick={tap}
          ondblclick={doubleTap}
          in:fly={slide(direction)}
          out:fly={slide(-direction)}
        />
      {/key}
      <button aria-label={t('Close photo')} class="close" type="button" onclick={close}>×</button>
      {#if count > 1}
        <span class="photo-count">{index + 1} / {count}</span>
        {#if index > 0}
          <button
            class="photo-step prev"
            type="button"
            aria-label={t('Previous photo')}
            onclick={() => step(-1)}>‹</button
          >
        {/if}
        {#if index < count - 1}
          <button
            class="photo-step next"
            type="button"
            aria-label={t('Next photo')}
            onclick={() => step(1)}>›</button
          >
        {/if}
        {#if thumbs}
          <div class="photo-strip" class:with-footer={!!footer}>
            {#each thumbs as thumb, i (i)}
              <button
                type="button"
                class:on={i === index}
                aria-label={t('Photo {n} of {total}', { n: i + 1, total: count })}
                aria-current={i === index}
                onclick={() => step(i - index)}
                >{#if thumb}<img src={thumb} alt="" />{/if}</button
              >
            {/each}
          </div>
        {:else}
          <span class="photo-dots" aria-hidden="true">
            {#each Array.from({ length: count }, (_v, i) => i) as i (i)}<i class:on={i === index}
              ></i>{/each}
          </span>
        {/if}
      {/if}
      {#if footer}<div class="photo-footer">{@render footer()}</div>{/if}
    </div>
  </div>
{/if}
