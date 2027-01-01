import { rightToLeft } from '#lib/i18n/index.ts';
/**
 * Phones: a swipe to the right opens the left rail (channels and communities), a swipe to the
 * left opens the right rail (activity), and the opposite swipe closes an open one (owner,
 * 2026-12-18). Swipes that something else owns are left alone: text fields, anything that
 * scrolls sideways (tab strips, photo strips), the map, and open popups or the photo viewer.
 */

export interface RailSwipeState {
  /** Swipes count only on phones, with no map, sheet or menu over the page. */
  on: boolean;
  left: boolean;
  right: boolean;
  /** Whether there is a right rail to open (signed out, there isn't). */
  rightRail?: boolean;
}

export interface RailSwipeActions {
  openLeft: () => void;
  openRight: () => void;
  close: () => void;
}

/** Far enough sideways, and clearly more sideways than up or down, to mean a swipe. */
const DISTANCE = 60;
const SLANT = 1.5;
const QUICK_MS = 700;

const OWNS_SWIPES =
  'input, textarea, select, [contenteditable="true"], .photo-viewer, .map-panel, .map-overlay, [aria-modal="true"]';
/** Weeks and months turn with a sideways swipe of their own; a pull down on them is the page's. */
const TURNS = '[data-own-swipe]';

function scrollsSideways(el: Element): boolean {
  if (el.scrollWidth <= el.clientWidth + 1) return false;
  const overflow = getComputedStyle(el).overflowX;
  return overflow === 'auto' || overflow === 'scroll';
}

/** Whether a touch starting on `target` belongs to something else, whichever way it goes. */
export function ownedElsewhere(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return true;
  if (target.closest(OWNS_SWIPES)) return true;
  for (let el: Element | null = target; el && el !== document.body; el = el.parentElement) {
    if (scrollsSideways(el)) return true;
  }
  return document.querySelector('[aria-modal="true"], .photo-viewer') !== null;
}

const turns = (target: EventTarget | null): boolean =>
  target instanceof Element && !!target.closest(TURNS);

/** What a finished swipe of `dx` should do, given which rail is open. */
export function swipeAction(
  dx: number,
  state: Pick<RailSwipeState, 'left' | 'right' | 'rightRail'>,
): keyof RailSwipeActions | null {
  if (state.left) return dx < 0 ? 'close' : null;
  if (state.right) return dx > 0 ? 'close' : null;
  if (dx > 0) return 'openLeft';
  return state.rightRail === false ? null : 'openRight';
}

/** Listens on the window; returns the clean-up. */
export function railSwipe(state: () => RailSwipeState, actions: RailSwipeActions): () => void {
  let start: { x: number; y: number; at: number } | null = null;
  const down = (event: TouchEvent): void => {
    const [touch] = event.touches;
    start =
      event.touches.length === 1 &&
      touch &&
      state().on &&
      !turns(event.target) &&
      !ownedElsewhere(event.target)
        ? { x: touch.clientX, y: touch.clientY, at: event.timeStamp }
        : null;
  };
  const up = (event: TouchEvent): void => {
    const end = event.changedTouches[0];
    const from = start;
    start = null;
    if (!from || !end || event.timeStamp - from.at > QUICK_MS || !state().on) return;
    // In Arabic the rails swap sides, so the swipes do too.
    const dx = (end.clientX - from.x) * (rightToLeft ? -1 : 1);
    const dy = end.clientY - from.y;
    if (Math.abs(dx) < DISTANCE || Math.abs(dx) < SLANT * Math.abs(dy)) return;
    const action = swipeAction(dx, state());
    if (action) actions[action]();
  };
  const cancel = (): void => void (start = null);
  window.addEventListener('touchstart', down, { passive: true });
  window.addEventListener('touchend', up, { passive: true });
  window.addEventListener('touchcancel', cancel, { passive: true });
  return () => {
    window.removeEventListener('touchstart', down);
    window.removeEventListener('touchend', up);
    window.removeEventListener('touchcancel', cancel);
  };
}
