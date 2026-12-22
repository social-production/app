import { rightToLeft } from '#lib/i18n/index.ts';
/**
 * A sideways swipe, told apart from a scroll: far enough across, at least twice as far across
 * as up or down, and quick. A slow or diagonal drag while scrolling the page is not a swipe
 * (it moved the calendar to another month, and so another day, mid-scroll).
 */
export interface SwipeStart {
  x: number;
  y: number;
  at: number;
}

export function swipeStart(e: TouchEvent): SwipeStart {
  const p = e.touches[0];
  return { x: p?.clientX ?? 0, y: p?.clientY ?? 0, at: Date.now() };
}

/** 1 for next (a swipe left), -1 for back, 0 for anything else. In Arabic it's the reverse. */
export function swipeStep(start: SwipeStart | null, e: TouchEvent): 1 | -1 | 0 {
  const p = e.changedTouches[0];
  if (!start || !p || e.touches.length > 0) return 0;
  const dx = p.clientX - start.x;
  const dy = p.clientY - start.y;
  if (Math.abs(dx) < 60 || Math.abs(dx) < 2 * Math.abs(dy) || Date.now() - start.at > 700) return 0;
  return dx < 0 !== rightToLeft ? 1 : -1;
}
