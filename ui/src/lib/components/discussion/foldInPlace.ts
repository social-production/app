import { tick } from 'svelte';

const FOLD_MS = 240;

/**
 * Fold or unfold a comment without the page jumping (owner, 2026-12-16 and 17: "jumpy when
 * shrinking a comment"; a folded comment should become a thin row, not keep its space). The
 * comment's height eases to its new size. Folding holds the old height first, so the page never
 * gets shorter in one step: near the bottom the browser would otherwise pull everything down at
 * once, which was the jump.
 */
export async function foldInPlace(
  row: HTMLElement | undefined,
  folding: boolean,
  change: () => void,
): Promise<void> {
  const card = row?.closest<HTMLElement>('.comment-card') ?? undefined;
  if (!row || !card || reducedMotion() || typeof card.animate !== 'function') {
    change();
    return;
  }
  const from = card.offsetHeight;
  if (folding) {
    card.style.height = `${from}px`;
    card.style.overflow = 'hidden';
    // A grid stretches its rows to a fixed height; keep the row at its own size to measure it.
    card.style.alignContent = 'start';
  }
  change();
  await tick();
  const to = folding ? foldedHeight(card, row) : card.offsetHeight;
  const done = () => {
    card.style.height = '';
    card.style.overflow = '';
    card.style.alignContent = '';
  };
  if (Math.abs(to - from) < 2) return done();
  const motion = card.animate(
    [
      { height: `${from}px`, overflow: 'hidden' },
      { height: `${to}px`, overflow: 'hidden' },
    ],
    { duration: FOLD_MS, easing: 'ease-in-out' },
  );
  motion.onfinish = done;
  motion.oncancel = done;
}

/** A folded comment is its own row and the card's padding (its replies are hidden). */
function foldedHeight(card: HTMLElement, row: HTMLElement): number {
  const style = getComputedStyle(card);
  return row.offsetHeight + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
}

function reducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}
