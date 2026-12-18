import { deviceIndex, deviceLocations } from './device.ts';
import { gatewayApi, GatewayError } from './gateway.ts';
import { homeGateway, inNativeApp } from './nodes.ts';

const NO_NODE = 'No node configured (VITE_SP_GATEWAYS).';

/** An index route: the desktop's own index first in the native app (ADR 0123), then the
 * home gateway. A device refusal of the request itself (4xx) is final; one that says the
 * device has no index ready (5xx) falls back to the gateway, or stands when there is none. */
function fromIndex<T>(
  route: string,
  query: Record<string, string>,
  gateway: (g: string) => Promise<T>,
): Promise<T> {
  const ask = (device?: unknown): Promise<T> => {
    const g = homeGateway();
    if (g) return gateway(g);
    return Promise.reject(device ?? new Error(NO_NODE));
  };
  if (!inNativeApp()) return ask();
  return deviceIndex<T>(route, query).catch((e: unknown) => {
    if (e instanceof GatewayError && e.status < 500) throw e;
    return ask(e);
  });
}

/** The public project feed (GET /index/projects). */
export function projectFeed<T>(query: Record<string, string>): Promise<T> {
  return fromIndex('projects', query, (g) => gatewayApi.projects<T>(g, query));
}

/** People whose name or bio matches (GET /index/people). */
export function peopleIndex<T>(query: Record<string, string>): Promise<T> {
  return fromIndex('people', query, (g) => gatewayApi.people<T>(g, query));
}

/** Channels and communities, first handle first (GET /index/scopes, ADR 0068). */
export function scopeIndex<T>(query: Record<string, string>): Promise<T> {
  return fromIndex('scopes', query, (g) => gatewayApi.scopes<T>(g, query));
}

/** Agents a bot review paused (GET /index/paused, ADR 0074). */
export function pausedIndex(): Promise<string[]> {
  return fromIndex('paused', {}, (g) => gatewayApi.paused(g));
}

/** The Network page's numbers: nodes, data, copies, servers (GET /index/network, ADR 0132). */
export function networkIndex<T>(): Promise<T> {
  return fromIndex('network', {}, (g) => gatewayApi.network<T>(g));
}

/** web's place routes on the home node's gateway (GET /locations/*, ADR 0079). The native
 * app runs them on the device instead, so places work with no gateway (ADR 0093). */
export function locationLookup<T>(
  route: 'search' | 'reverse' | 'ip-hint',
  query: Record<string, string>,
): Promise<T> {
  if (inNativeApp()) return deviceLocations<T>(route, query);
  const gateway = homeGateway();
  if (!gateway) return Promise.reject(new Error(NO_NODE));
  return gatewayApi.locations<T>(gateway, route, query);
}

/** web's `/feeds/map-markers` and `/feeds/region` (ADR 0082–0084). */
export function placeIndex<T>(
  route: 'map-markers' | 'region' | 'links',
  query: Record<string, string>,
): Promise<T> {
  return fromIndex(route, query, (g) => gatewayApi.places<T>(g, route, query));
}
