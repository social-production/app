/**
 * How a feed is laid out on a computer (ADR 0203): 1 to 3 columns, how wide each may be, and
 * plain rows or cards. What was chosen is kept; what doesn't fit shows as fewer columns.
 */
export const COLUMN_GAP = 16;
/** Narrower than this and a card's own buttons no longer fit on one line. */
export const MIN_COLUMN = 380;
export const MAX_COLUMNS = 3;

export interface FeedLook {
  columns: number;
  /** The widest each column may be, in px. */
  width: number;
  cards: boolean;
}

/** Nobody has chosen: today's one column of plain rows, a third wider than its old 720 px. */
export const DEFAULT_LOOK: FeedLook = { columns: 1, width: 960, cards: false };

export const columnsThatFit = (room: number): number =>
  Math.min(MAX_COLUMNS, Math.max(1, Math.floor((room + COLUMN_GAP) / (MIN_COLUMN + COLUMN_GAP))));

/** The widest `columns` columns can be in `room`. */
export const widestColumn = (room: number, columns: number): number =>
  Math.floor((room - COLUMN_GAP * (columns - 1)) / columns);

export interface ShownLook extends FeedLook {
  /** The whole feed's width, gaps included. */
  total: number;
  /** The slider's far end. */
  widest: number;
}

/** What of `look` fits in `room`. */
export function lookIn(look: FeedLook, room: number): ShownLook {
  const columns = Math.min(look.columns, columnsThatFit(room));
  const widest = Math.max(MIN_COLUMN, widestColumn(room, columns));
  const width = Math.min(look.width, widest);
  return {
    columns,
    width,
    cards: look.cards,
    total: columns * width + COLUMN_GAP * (columns - 1),
    widest,
  };
}

/** A saved choice, or the default where it is missing or makes no sense. */
export function lookFrom(saved: unknown): FeedLook {
  const was = (saved && typeof saved === 'object' ? saved : {}) as Partial<FeedLook>;
  const { columns, width, cards } = was;
  return {
    columns: [1, 2, 3].includes(columns as number) ? (columns as number) : DEFAULT_LOOK.columns,
    width:
      typeof width === 'number' && width >= MIN_COLUMN && width < 10_000
        ? Math.round(width)
        : DEFAULT_LOOK.width,
    cards: cards === true,
  };
}

export interface Placed {
  top: number;
  /** null: across every column. */
  column: number | null;
}

/**
 * Where each piece of a feed goes, in the feed's own order: cards are dealt to the columns in
 * turn, so more of them at the end never move the ones already there. A piece that is `wide`
 * (the end of the feed) goes across, under everything before it.
 */
export function dealCards(
  pieces: { height: number; wide: boolean }[],
  columns: number,
  gap: number,
): { placed: Placed[]; height: number } {
  const ends = Array.from({ length: columns }, () => 0);
  let next = 0;
  let bottom = 0;
  const placed = pieces.map(({ height, wide }): Placed => {
    if (wide) {
      const top = Math.max(...ends);
      ends.fill(height > 0 ? top + height + gap : top);
      next = 0;
      bottom = Math.max(bottom, top + height);
      return { top, column: null };
    }
    const column = next++ % columns;
    const top = ends[column] ?? 0;
    ends[column] = top + height + gap;
    bottom = Math.max(bottom, top + height);
    return { top, column };
  });
  return { placed, height: bottom };
}
