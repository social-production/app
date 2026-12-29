import { lookFrom, lookIn, type FeedLook, type ShownLook } from '#lib/domain/feedColumns.ts';

/** How feeds look on a computer (ADR 0203), kept on this device like the other look settings. */
const KEY = 'sp_feed_look';
/** The page's own padding, left and right (`.main-content`). */
const PADDING = 16;

function read(): FeedLook {
  try {
    return lookFrom(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return lookFrom(null);
  }
}

let chosen = $state.raw<FeedLook>(read());
let room = $state(0);

export const feedLook = {
  get chosen(): FeedLook {
    return chosen;
  },
  /** The space between the side panels; 0 on phones, where a feed is always one plain column. */
  get room(): number {
    return room;
  },
  /** How wide the page of a feed is. */
  get width(): number {
    return feedLook.shown?.total ?? chosen.width;
  },
  /** What shows now, or null where the choice doesn't apply. */
  get shown(): ShownLook | null {
    return room > 0 ? lookIn(chosen, room) : null;
  },
};

/** The shell says how much space there is. */
export function setFeedRoom(content: number, compact: boolean): void {
  room = compact ? 0 : Math.max(0, content - PADDING);
}

export function setFeedLook(patch: Partial<FeedLook>): void {
  chosen = lookFrom({ ...chosen, ...patch });
  try {
    localStorage.setItem(KEY, JSON.stringify(chosen));
  } catch {
    // Private windows: the choice holds until the page closes.
  }
}
