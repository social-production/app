/**
 * The links overlay's MapLibre layers (ADR 0154): voted links solid, automatic links dashed
 * with arrows along them pointing the way things moved; the focus's direct links bright
 * green, links further out grey, ended links faded.
 */
import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl';

import type { MapLinkLine } from './types.ts';

const SOURCE = 'sp-links';
const ARROW = 'sp-link-arrow';
const GREEN = '#1F9A57';
const BRIGHT = '#16a34a';
const GREY = '#8f9a94';

/** A small white-edged arrow head, drawn once (no glyph font needed). */
function arrowImage(): ImageData {
  const size = 24;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d');
  if (!g) return new ImageData(size, size);
  g.beginPath();
  g.moveTo(5, 4);
  g.lineTo(20, 12);
  g.lineTo(5, 20);
  g.closePath();
  g.fillStyle = '#ffffff';
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = '#ffffff';
  g.stroke();
  return g.getImageData(0, 0, size, size);
}

const color = ['match', ['get', 'tone'], 'direct', BRIGHT, 'far', GREY, GREEN] as unknown as string;
const width = ['match', ['get', 'tone'], 'direct', 4, 'far', 2, 3] as unknown as number;
const opacity = ['case', ['get', 'active'], 0.95, 0.35] as unknown as number;

export function ensureLinkLayers(map: MapLibreMap): void {
  if (map.getSource(SOURCE)) return;
  map.addSource(SOURCE, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  if (!map.hasImage(ARROW)) map.addImage(ARROW, arrowImage(), { sdf: true });
  const paint = { 'line-color': color, 'line-width': width, 'line-opacity': opacity };
  map.addLayer({
    id: 'sp-links-voted',
    type: 'line',
    source: SOURCE,
    filter: ['==', ['get', 'kind'], 'voted'],
    layout: { 'line-cap': 'round' },
    paint,
  });
  map.addLayer({
    id: 'sp-links-moved',
    type: 'line',
    source: SOURCE,
    filter: ['!=', ['get', 'kind'], 'voted'],
    paint: { ...paint, 'line-dasharray': [2, 1.5] },
  });
  map.addLayer({
    id: 'sp-links-arrows',
    type: 'symbol',
    source: SOURCE,
    filter: ['!=', ['get', 'kind'], 'voted'],
    layout: {
      'symbol-placement': 'line',
      'symbol-spacing': 90,
      'icon-image': ARROW,
      'icon-size': 0.7,
      'icon-rotation-alignment': 'map',
      'icon-allow-overlap': true,
    },
    paint: { 'icon-color': color, 'icon-opacity': opacity },
  });
}

export function setLinkLines(map: MapLibreMap, lines: MapLinkLine[]): void {
  ensureLinkLayers(map);
  (map.getSource(SOURCE) as GeoJSONSource | undefined)?.setData({
    type: 'FeatureCollection',
    features: lines.map((l) => ({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: [l.from, l.to] },
      properties: { kind: l.kind, tone: l.tone, active: l.active },
    })),
  });
}
