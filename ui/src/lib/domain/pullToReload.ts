/**
 * Pull down to reload (ADR 0206): how far the page follows the finger, and when letting go reloads.
 */

/** A finger moves this far before it is clear which way it goes. */
const SLOP = 10;
/** Clearly more down than sideways. */
const SLANT = 1.5;
/** The finger's way down for letting go to reload, and how far the page ever follows. */
export const READY = 130;
const FARTHEST = 74;

export type Way = 'unsure' | 'down' | 'other';

/** Which way a finger that moved this far is going: only `down` pulls. */
export function wayOf(dx: number, dy: number): Way {
  if (Math.hypot(dx, dy) < SLOP) return 'unsure';
  return dy > 0 && dy > SLANT * Math.abs(dx) ? 'down' : 'other';
}

/** How far (px) the page comes down for a finger `dy` further, half as far as it. */
export const follow = (dy: number): number =>
  Math.min(FARTHEST, (FARTHEST * Math.max(0, dy)) / READY);

/** Far enough that letting go reloads. */
export const ready = (dy: number): boolean => dy >= READY;

/** Pages that don't: the map moves under the finger, a form keeps what was typed, sign-up and
 * the pages with a fixed text have nothing to load. */
const NOT = [
  '/map',
  '/onboarding',
  '/link-device',
  '/delete-account',
  '/about',
  '/agreement',
  '/privacy',
  '/child-safety',
  '/assets/guide',
];

export const pullsToReload = (path: string): boolean =>
  !NOT.includes(path) && !path.startsWith('/create/');
