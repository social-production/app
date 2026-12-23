import type { Map as MapLibreMap } from 'maplibre-gl';
import { pointsBounds } from './geo.ts';

/** Maps whose style has loaded once: tiles loading after a camera move make `isStyleLoaded`
 * false again, but layers can be set. */
const ready = new WeakSet<MapLibreMap>();

/** Run `task` once the map's style is there (now, if it already loaded once). */
export function onStyleReady(map: MapLibreMap, task: () => void): void {
  if (ready.has(map) || map.isStyleLoaded()) {
    ready.add(map);
    return task();
  }
  let done = false;
  const run = (): void => {
    if (done) return;
    done = true;
    ready.add(map);
    task();
  };
  map.once('load', run);
  map.once('idle', run);
}

/** How much of the map's bottom the open card covers. */
function covered(map: MapLibreMap): number {
  const box = map.getContainer().getBoundingClientRect();
  const card = map.getContainer().parentElement?.querySelector('.map-peek');
  return card ? Math.max(0, box.bottom - card.getBoundingClientRect().top) : 0;
}

/** Pan so a pin sits in the middle of what the open card leaves free; false when it is already
 * well inside it. The pin's head stands about 50px above its point. */
export function reveal(map: MapLibreMap, at: { latitude: number; longitude: number }): boolean {
  const { clientWidth: width, clientHeight: height } = map.getContainer();
  const free = height - covered(map);
  const p = map.project([at.longitude, at.latitude]);
  if (p.x > 40 && p.x < width - 40 && p.y > 70 && p.y < free - 14) return false;
  const y = Math.min(free - 14, free / 2 + 28);
  map.panTo([at.longitude, at.latitude], { offset: [0, y - height / 2], duration: 280 });
  return true;
}

/** Fit `[lng, lat]` points with room for the card at the bottom; `done` runs once the camera
 * stops, or straight away when it was already there (no move, so no `moveend`). */
export function fitPoints(map: MapLibreMap, points: [number, number][], done?: () => void): void {
  let called = false;
  const finish = (): void => {
    if (called) return;
    called = true;
    done?.();
  };
  map.once('moveend', finish);
  window.setTimeout(finish, 800);
  map.fitBounds(pointsBounds(points), {
    padding: { top: 70, left: 40, right: 40, bottom: (covered(map) || 236) + 24 },
    maxZoom: 14,
    duration: 450,
  });
}
