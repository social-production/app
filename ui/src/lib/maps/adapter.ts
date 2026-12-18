/** web's map adapter boundary (`maps/adapter.ts`): MapLibre is an implementation detail;
 * tests may swap the factory. */
import { MapLibreAdapter } from './maplibre.ts';
import type { MapAdapter } from './types.ts';

export type {
  MapAdapter,
  MapLinkLine,
  MapMarker,
  MapViewport,
  MapViewportChange,
  PinPictures,
} from './types.ts';

type Factory = (navigate: (href: string) => void) => MapAdapter;

const browserAdapter: Factory = (navigate) => new MapLibreAdapter(navigate);
const factory: Factory = browserAdapter;

export function createMapAdapter(navigate: (href: string) => void): MapAdapter {
  return factory(navigate);
}
