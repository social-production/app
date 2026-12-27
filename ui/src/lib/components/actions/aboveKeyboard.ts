/**
 * Lift a full-screen layer clear of the on-screen keyboard. Android shrinks the page itself
 * (`interactive-widget` in app.html); an iPhone lays the keyboard over it, and only the visual
 * viewport tells. Sets `--keyboard`, which ux/stepbuttons.css takes off the layer's height.
 * Either way the layer's own scroller gets smaller under the field you just tapped, and the browser
 * leaves it there, below the buttons: it is scrolled back into sight.
 */
export function aboveKeyboard(node: HTMLElement): (() => void) | undefined {
  const view = window.visualViewport;
  if (!view) return undefined;
  let height = view.height;
  const show = (): void => {
    const field = document.activeElement;
    if (field?.matches('input, textarea, [contenteditable]') && node.contains(field))
      field.scrollIntoView({ block: 'nearest' });
  };
  const sync = (): void => {
    const covered = view.scale > 1 ? 0 : window.innerHeight - view.height - view.offsetTop;
    // Less than this is a browser bar, not a keyboard.
    node.style.setProperty('--keyboard', covered > 120 ? `${Math.round(covered)}px` : '0px');
    if (view.scale === 1 && view.height < height) requestAnimationFrame(show);
    height = view.height;
  };
  sync();
  view.addEventListener('resize', sync);
  view.addEventListener('scroll', sync);
  return () => {
    view.removeEventListener('resize', sync);
    view.removeEventListener('scroll', sync);
  };
}
