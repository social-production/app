import { t } from '#lib/i18n/index.ts';
/** The seed node's HTTP API (services/gateway/src/routes). */

export interface Ceremony {
  ceremony: string;
  options: { publicKey: unknown };
}

export interface GatewaySession {
  agent: string;
  appWsUrl: string;
  token: number[];
  capSecret: number[];
  deviceSecret: number[];
  cells: { dna: string; agent: string }[];
}

export interface Resumed {
  agent: string;
  appWsUrl: string;
  token: number[];
}

/** An error the gateway explained in a sentence meant for people. */
export class GatewayError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/**
 * POST `body` as plain text, which a browser sends to another origin at once; labelled as JSON it
 * asks permission first, one more round trip (ADR 0173). Only for the routes that take it
 * (`routes/plain_json.rs`). A gateway from before that answers 415 and gets it labelled.
 */
export async function postPlain(gateway: string, path: string, body: unknown): Promise<Response> {
  const text = JSON.stringify(body);
  const response = await fetch(new URL(path, gateway), { method: 'POST', body: text });
  if (response.status !== 415) return response;
  return fetch(new URL(path, gateway), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: text,
  });
}

async function post<T>(gateway: string, path: string, body: unknown = {}): Promise<T> {
  const response = await fetch(new URL(path, gateway), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return answerOf<T>(response);
}

async function answerOf<T>(response: Response): Promise<T> {
  const json: unknown = await response.json().catch(() => ({}));
  if (!response.ok) {
    // A bare 404 means this page is newer than the node it talks to (mid-deploy).
    const fallback =
      response.status === 404
        ? 'The site is updating. Please try again in a minute.'
        : t('The server answered {status}.', { status: response.status });
    const message = (json as { error?: string }).error ?? fallback;
    throw new GatewayError(message, response.status);
  }
  return json as T;
}

export type OpenMode = 'signup' | 'restore' | 'signin';

export interface OpenBody {
  mode: OpenMode;
  challenge?: string;
  nonce?: string;
  seed: number[];
  signingKey: number[];
}

async function get<T>(gateway: string, path: string, query: Record<string, string>): Promise<T> {
  const url = new URL(path, gateway);
  for (const [key, value] of Object.entries(query)) url.searchParams.set(key, value);
  const response = await fetch(url);
  if (!response.ok) {
    // The place routes explain a refusal with web's error code (ADR 0079).
    const json: unknown = await response.json().catch(() => ({}));
    const code = (json as { error?: string }).error;
    throw new GatewayError(
      code ?? t('The server answered {status}.', { status: response.status }),
      response.status,
    );
  }
  return (await response.json()) as T;
}

export interface CellsBody {
  signingKey: number[];
  deviceSecret: number[];
  capSecret: number[];
  dnaHashes: number[][];
}

/** A signed-in device, as `/session/cells` and the push routes check it. */
export interface Device {
  signingKey: number[];
  deviceSecret: number[];
}

/** A browser's push subscription and its choices (ADR 0108). */
export interface PushBody extends Device {
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } };
  muted: string[];
  details: boolean;
}

/** What waits under a code: a browser this server signs in, or an app with its own key. */
export type LinkTarget =
  { kind: 'browser'; device: string } | { kind: 'app'; device: string; key: string };

/** What a signed-in device makes for a new one (the health zome's `Parcel`). */
export interface Parcel {
  joining: number[];
  letterbox: number[];
  signature: number[];
}

export type Collected =
  | { pending: true }
  | (GatewaySession & { letterbox: number[] })
  | { joining: number[]; letterbox: number[] };

export interface RemovalBody {
  seed: number[];
  device: string;
  /** Microseconds. */
  at: number;
  keep: string[];
  /** The next letterbox's turn. */
  turn: number;
}

export interface SignedRemoval {
  /** Whose words they were. */
  person: string;
  signature: number[];
  letterbox: { key: number[]; turn: number; signature: number[]; seed: number[] };
}

/** A browser signed in to this account on the server. */
export interface BrowserView {
  key: string;
  userAgent: string;
  /** Unix seconds. */
  seen: number;
  this: boolean;
}

/** A route that answers with nothing. */
async function done(gateway: string, path: string, body: unknown): Promise<void> {
  await post<unknown>(gateway, path, body);
}

export const gatewayApi = {
  pow: (g: string) => post<{ challenge: string; bits: number }>(g, '/account/pow'),
  open: (g: string, body: OpenBody) => post<GatewaySession>(g, '/account/open', body),
  loginStart: (g: string) => post<Ceremony>(g, '/account/login/start'),
  loginFinish: (g: string, body: { ceremony: string; credential: unknown; signingKey: number[] }) =>
    post<GatewaySession>(g, '/account/login/finish', body),
  passkeyStart: (g: string, body: { signingKey: number[]; deviceSecret: number[]; name: string }) =>
    post<Ceremony>(g, '/account/passkey/start', body),
  passkeyFinish: (g: string, body: { ceremony: string; credential: unknown }) =>
    post<{ saved: boolean }>(g, '/account/passkey/finish', body),
  /** Whether the network has an account for `agent`; null while the node can't tell yet. */
  known: (g: string, agent: string) =>
    get<{ known: boolean | null; hosted?: boolean }>(g, '/account/known', { agent }),
  /** Linking a device by QR or three words (ADR 0145). */
  linkWait: (g: string, body: { device: string; signingKey?: number[]; key?: string }) =>
    post<{ code: string; poll: string }>(g, '/account/link/wait', body),
  linkHost: (g: string, person: string) =>
    post<{ key: string }>(g, '/account/link/host', { person }),
  linkPeek: (g: string, code: string) => post<LinkTarget>(g, '/account/link/peek', { code }),
  linkApprove: (g: string, body: { code: string; parcel: Parcel } | (Device & { code: string })) =>
    done(g, '/account/link/approve', body),
  linkCollect: (g: string, poll: string) => post<Collected>(g, '/account/link/collect', { poll }),
  /** The person's devices (ADR 0175). */
  signRemoval: (g: string, body: RemovalBody) => post<SignedRemoval>(g, '/account/removal', body),
  browsers: (g: string, who: Device) => post<BrowserView[]>(g, '/account/browsers', who),
  forgetBrowser: (g: string, body: Device & { browser: string; seed?: number[] }) =>
    done(g, '/account/browsers/forget', body),
  letterbox: (g: string, body: Device & { seed: number[] }) => done(g, '/account/letterbox', body),
  /** `early`: the answer to the same question, when index.html has asked it already. */
  resume: async (g: string, signingKey: number[], early?: Response) =>
    answerOf<Resumed>(early ?? (await postPlain(g, '/session/resume', { signingKey }))),
  alive: (g: string, signingKey: number[]) =>
    post<{ woke: boolean }>(g, '/session/alive', { signingKey }),
  cells: (g: string, body: CellsBody) => post<{ granted: number }>(g, '/session/cells', body),
  pushKey: (g: string) => get<{ publicKey: string }>(g, '/push/key', {}),
  pushSubscribe: (g: string, body: PushBody) => post<{ ok: boolean }>(g, '/push/subscribe', body),
  pushUnsubscribe: (g: string, body: Device & { endpoint: string }) =>
    post<{ ok: boolean }>(g, '/push/unsubscribe', body),
  projects: <T>(g: string, query: Record<string, string>) => get<T>(g, '/index/projects', query),
  people: <T>(g: string, query: Record<string, string>) => get<T>(g, '/index/people', query),
  scopes: <T>(g: string, query: Record<string, string>) => get<T>(g, '/index/scopes', query),
  paused: (g: string) => get<string[]>(g, '/index/paused', {}),
  /** The Network page's numbers (ADR 0132). */
  network: <T>(g: string) => get<T>(g, '/index/network', {}),
  /** web's map markers and Region feed over the index (ADR 0082–0084). */
  places: <T>(
    g: string,
    route: 'map-markers' | 'region' | 'links',
    query: Record<string, string>,
  ) => get<T>(g, `/index/${route}`, query),
  /** Place search and reverse lookup (ADR 0079). */
  locations: <T>(g: string, route: 'search' | 'reverse', query: Record<string, string>) =>
    get<T>(g, `/locations/${route}`, query),
};
