import { t } from '#lib/i18n/index.ts';

import { deviceIndex, deviceLocations } from './device.ts';
import { gatewayApi, GatewayError } from './gateway.ts';
import { homeGateway, inNativeApp } from './nodes.ts';
import { pageRead } from './pageReads.ts';

const NO_NODE = 'No node configured (VITE_SP_GATEWAYS).';

/** An index route: the desktop's own index first in the native app (ADR 0123), then the
 * home gateway. A device refusal of the request itself (4xx) is final; one that says the
 * device has no index ready (5xx) falls back to the gateway, or stands when there is none. */
function fromIndex<T>(
  route: string,
  query: Record<string, string>,
  gateway: (g: string) => Promise<T>,
): Promise<T> {
  // Where you are looking around stays off the device's storage.
  const read = { cell: 'index', fn: route, payload: query, open: route !== 'region' };
  return pageRead(read, () => onceRead(() => fromNode(route, query, gateway)));
}

function fromNode<T>(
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

const RETRY_MS = 1_000;
const GIVE_UP_MS = 10 * 60_000;
const hears = new Set<(waiting: boolean) => void>();
let waiting = 0;

/** Hear when reads start and stop waiting for a node that has just started. */
export function onIndexWait(hear: (waiting: boolean) => void): void {
  hears.add(hear);
}

function wait(by: 1 | -1): void {
  waiting += by;
  for (const hear of hears) hear(waiting > 0);
}

/** A node that has just started reads every listed space before it can answer (minutes on the
 * live seed) and says `index_not_ready` until then. Asking again keeps the screen loading
 * instead of showing an empty network. */
async function onceRead<T>(ask: () => Promise<T>): Promise<T> {
  const notReady = (e: unknown): boolean =>
    e instanceof GatewayError && e.status === 503 && e.message === 'index_not_ready';
  try {
    return await ask();
  } catch (e) {
    if (!notReady(e)) throw e;
  }
  wait(1);
  try {
    for (const until = Date.now() + GIVE_UP_MS; Date.now() < until;) {
      await new Promise((done) => setTimeout(done, RETRY_MS));
      try {
        return await ask();
      } catch (e) {
        if (!notReady(e)) throw e;
      }
    }
    throw new Error(t('The network is still loading. Try again in a few minutes.'));
  } finally {
    wait(-1);
  }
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
  route: 'search' | 'reverse',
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
