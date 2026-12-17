import { tick } from 'svelte';

/**
 * Fold or unfold a comment without the page jumping (owner, 2026-12-16: "jumpy when shrinking
 * a comment" on a phone). The folded row stays where your finger was: the page scrolls by
 * however far it moved. Near the bottom, folding would leave the page shorter than where you
 * are, and the browser would pull everything down; the list keeps its height until you unfold.
 */
export async function foldInPlace(row: HTMLElement | undefined, change: () => void): Promise<void> {
  const list = row?.closest<HTMLElement>('.discussion-shell > .stack');
  const before = row?.getBoundingClientRect().top;
  if (list && !list.style.minHeight) list.style.minHeight = `${list.offsetHeight}px`;
  change();
  await tick();
  if (!row || before === undefined) return;
  const moved = row.getBoundingClientRect().top - before;
  if (Math.abs(moved) > 1) window.scrollBy({ top: moved, behavior: 'instant' });
  // Unfolded again, nothing is left folded: the list may shrink back.
  if (list && !list.querySelector('.comment-body-block[hidden]')) list.style.minHeight = '';
}
