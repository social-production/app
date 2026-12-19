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
    padding: { top: 70, left: 40, right: 40, bottom: 260 },
    maxZoom: 14,
    duration: 450,
  });
}
