/**
 * A card open over the map says how tall it is (`--map-card` on the stage), so the button beside
 * it can sit just above it (owner, 23 Dec 2026: nothing at the top, where a phone's camera is).
 */
export function mapCard(card: HTMLElement): { destroy: () => void } {
  const stage = card.closest<HTMLElement>('.map-stage');
  const id = `${Date.now()}-${Math.random()}`;
  const measure = (): void => {
    if (!stage) return;
    stage.dataset.card = id;
    stage.style.setProperty('--map-card', `${card.offsetHeight}px`);
  };
  const watch = new ResizeObserver(measure);
  watch.observe(card);
  measure();
  return {
    destroy: () => {
      watch.disconnect();
      // The next card may already have measured itself.
      if (stage?.dataset.card === id) stage.style.removeProperty('--map-card');
    },
  };
}
