import type { Map as MapLibreMap } from 'maplibre-gl';

/** The search radius's fill and outline (web's radius circle), once per map. */
export function addRadiusLayers(map: MapLibreMap, source: string): void {
  if (map.getSource(source)) return;
  map.addSource(source, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({
    id: 'sp-radius-fill',
    type: 'fill',
    source,
    paint: { 'fill-color': '#2563eb', 'fill-opacity': 0.08 },
  });
  map.addLayer({
    id: 'sp-radius-line',
    type: 'line',
    source,
    paint: { 'line-color': '#2563eb', 'line-opacity': 0.35, 'line-width': 2 },
  });
}
