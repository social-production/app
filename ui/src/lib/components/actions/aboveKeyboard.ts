/**
 * Lift a full-screen layer clear of the on-screen keyboard. Android shrinks the page itself
 * (`interactive-widget` in app.html); an iPhone lays the keyboard over it, and only the visual
 * viewport tells. Sets `--keyboard`, which ux/stepbuttons.css takes off the layer's height.
 */
export function aboveKeyboard(node: HTMLElement): (() => void) | undefined {
  const view = window.visualViewport;
  if (!view) return undefined;
  const sync = (): void => {
    const covered = view.scale > 1 ? 0 : window.innerHeight - view.height - view.offsetTop;
    // Less than this is a browser bar, not a keyboard.
    node.style.setProperty('--keyboard', covered > 120 ? `${Math.round(covered)}px` : '0px');
  };
  sync();
  view.addEventListener('resize', sync);
  view.addEventListener('scroll', sync);
  return () => {
    view.removeEventListener('resize', sync);
    view.removeEventListener('scroll', sync);
  };
}
