/** Where the page is. Phones scroll the window; on a computer the middle column scrolls by itself
 * between the side panels (shell.css), and the window never moves. */
export const scrolled = (): number =>
  Math.max(0, window.scrollY, document.querySelector('.main-content')?.scrollTop ?? 0);

/** Back to the top of the page, whichever of the two scrolls. */
export function scrollPageToTop(): void {
  window.scrollTo({ top: 0 });
  document.querySelector('.main-content')?.scrollTo({ top: 0 });
}
