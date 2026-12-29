import { wayOf } from '#lib/domain/pullToReload.ts';
import { scrolled } from '#lib/stores/pageScroll.ts';

import { ownedElsewhere } from './railSwipe.ts';

interface Pull {
  /** A reload is running: a new pull waits. */
  busy: () => boolean;
  /** The finger is this far (px) below where it started. */
  moved: (dy: number) => void;
  released: (dy: number) => void;
}

const FIELD = 'input, textarea, select, [contenteditable="true"]';

/** Something under the finger scrolls up and down by itself: a chat, a long list in a box. */
function scrollsInside(target: Element): boolean {
  for (let el: Element | null = target; el && !el.matches('.main-content'); el = el.parentElement) {
    if (el.scrollHeight <= el.clientHeight + 1) continue;
    if (/auto|scroll/.test(getComputedStyle(el).overflowY)) return true;
  }
  return false;
}

/** Whether a finger put down here may pull the page: at its very top, on the page itself (not on a
 * map, a pop-up, a side panel or something that scrolls sideways), and nobody is typing. */
function mayPull(target: EventTarget | null): boolean {
  if (!(target instanceof Element) || !target.closest('.main-content')) return false;
  if (scrolled() > 0 || document.activeElement?.matches(FIELD)) return false;
  return !ownedElsewhere(target) && !scrollsInside(target);
}

/** Listens on the window; returns the clean-up. It never holds up scrolling (passive). */
export function pullGesture(pull: Pull): () => void {
  let start: { x: number; y: number } | null = null;
  let pulling = false;
  let way = 0;
  const stop = (): void => {
    if (pulling) pull.moved(0);
    start = null;
    pulling = false;
    way = 0;
  };
  const down = (event: TouchEvent): void => {
    stop();
    const [touch] = event.touches;
    if (event.touches.length !== 1 || !touch || pull.busy() || !mayPull(event.target)) return;
    start = { x: touch.clientX, y: touch.clientY };
  };
  const move = (event: TouchEvent): void => {
    const [touch] = event.touches;
    if (!start || !touch) return;
    const dy = touch.clientY - start.y;
    if (!pulling) {
      const going = wayOf(touch.clientX - start.x, dy);
      if (going === 'other') stop();
      if (going !== 'down') return;
      pulling = true;
    }
    if (scrolled() > 0) return stop();
    way = Math.max(0, dy);
    pull.moved(way);
  };
  const up = (): void => {
    const [was, far] = [pulling, way];
    stop();
    if (was) pull.released(far);
  };
  const passive = { passive: true } as const;
  addEventListener('touchstart', down, passive);
  addEventListener('touchmove', move, passive);
  addEventListener('touchend', up, passive);
  addEventListener('touchcancel', stop, passive);
  return () => {
    removeEventListener('touchstart', down);
    removeEventListener('touchmove', move);
    removeEventListener('touchend', up);
    removeEventListener('touchcancel', stop);
  };
}
