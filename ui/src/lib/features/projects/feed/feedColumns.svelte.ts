import { untrack } from 'svelte';

import { COLUMN_GAP, dealCards } from '#lib/domain/feedColumns.ts';
import { feedLook } from '#lib/stores/feedLook.svelte.ts';

/** Parts of a feed that aren't cards when they stand among them. */
const ACROSS = '.scope-pin-notice, .empty-block';
const PLACE = ['position', 'top', 'inset-inline-start', 'width'] as const;

/**
 * Puts a feed's cards in columns (ADR 0203). They stay one list in the feed's order, so reading
 * aloud and the Tab key follow it; only where each is drawn changes, and again whenever a card
 * grows (a photo came in) or more arrive. Call it while the component starts.
 */
export function feedColumns(stack: () => HTMLElement | undefined, cards: () => number): void {
  $effect(() => {
    const el = stack();
    const columns = feedLook.shown?.columns ?? 1;
    const spaced = feedLook.shown?.cards ?? false;
    if (!el || columns < 2) return;
    return untrack(() => inColumns(el, columns, spaced ? COLUMN_GAP : 0, cards));
  });
}

function inColumns(
  stack: HTMLElement,
  columns: number,
  gap: number,
  cards: () => number,
): () => void {
  let seen: HTMLElement[] = [];
  const column = `(100% - ${COLUMN_GAP * (columns - 1)}px) / ${columns}`;
  const lay = (): void => {
    const children = [...stack.children] as HTMLElement[];
    const count = cards();
    const across = children.map((child, i) => i >= count || child.matches(ACROSS));
    // Widths first: a card's height depends on its own.
    children.forEach((child, i) => {
      child.style.position = 'absolute';
      child.style.width = across[i] ? '100%' : `calc(${column})`;
    });
    const heights = children.map((child) => child.getBoundingClientRect().height);
    const { placed, height } = dealCards(
      heights.map((h, i) => ({ height: h, wide: across[i] ?? false })),
      columns,
      gap,
    );
    children.forEach((child, i) => {
      const at = placed[i];
      if (!at) return;
      child.style.top = `${at.top}px`;
      child.style.insetInlineStart = `calc(${at.column ?? 0} * (${column} + ${COLUMN_GAP}px))`;
    });
    stack.style.height = `${height}px`;
    // The hairline between plain columns stops where the cards do.
    const end = placed[across.indexOf(true)]?.top ?? height;
    stack.style.setProperty('--feed-cards', `${Math.max(0, end - 14)}px`);
    for (const gone of seen.filter((child) => !children.includes(child))) sizes.unobserve(gone);
    for (const child of children.filter((c) => !seen.includes(c))) sizes.observe(child);
    seen = children;
  };
  const sizes = new ResizeObserver(lay);
  const list = new MutationObserver(lay);
  list.observe(stack, { childList: true });
  lay();
  return () => {
    sizes.disconnect();
    list.disconnect();
    stack.style.height = '';
    stack.style.removeProperty('--feed-cards');
    for (const child of seen) for (const name of PLACE) child.style.removeProperty(name);
  };
}
