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

/** The gateway's answer for an account that moved to the desktop app (ADR 0092). */
export const ACCOUNT_MOVED = 410;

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
 * asks permission first, one more round trip (ADR 0172). Only for the routes that take it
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
  /** Host again an account that moved to the desktop app (ADR 0092). */
  reclaim?: boolean;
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
  retire: (g: string, body: { agent: string; at: number; signature: number[] }) =>
    post<{ retired: boolean }>(g, '/account/retire', body),
  /** Whether the network has an account for `agent`; null while the node can't tell yet. */
  known: (g: string, agent: string) =>
    get<{ known: boolean | null }>(g, '/account/known', { agent }),
  /** Linking a device by QR or three words (ADR 0145). */
  linkWait: (g: string, body: { signingKey: number[]; device: string }) =>
    post<{ code: string; poll: string }>(g, '/account/link/wait', body),
  linkKey: (g: string, agent: string) => post<{ code: string }>(g, '/account/link/key', { agent }),
  linkPeek: (g: string, code: string) =>
    post<{ kind: 'session'; device: string } | { kind: 'key'; agent: string }>(
      g,
      '/account/link/peek',
      { code },
    ),
  linkApprove: (g: string, body: Device & { code: string }) =>
    post<unknown>(g, '/account/link/approve', body),
  linkCollect: (g: string, poll: string) =>
    post<GatewaySession | { pending: true }>(g, '/account/link/collect', { poll }),
  resume: async (g: string, signingKey: number[]) =>
    answerOf<Resumed>(await postPlain(g, '/session/resume', { signingKey })),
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
  /** Place search, reverse lookup and the IP hint (ADR 0079). */
  locations: <T>(
    g: string,
    route: 'search' | 'reverse' | 'ip-hint',
    query: Record<string, string>,
  ) => get<T>(g, `/locations/${route}`, query),
};
