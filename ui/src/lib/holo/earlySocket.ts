/**
 * A signed-in browser's socket to its server takes three round trips to open, and the app can
 * only ask for one once its code is running and the server has answered a first call. So
 * `index.html` opens it before any of that (ui/early.mjs, ADR 0173), for a browser that was
 * signed in when it last closed, and the client takes it over here. It carries nothing until the
 * client identifies itself with the token it gets in the meantime, which `index.html` asks for too.
 */
import { WsClient } from '@holochain/client';

/** Whose account this browser had open, by agent key. Also read by `ui/early.mjs`. */
const KEY = 'sp.account';

/** What `/session/resume` asks for: also read by `ui/early.mjs`. Only the public half of this
 * browser's key; the session itself stays in IndexedDB (keys.ts), which a phone needs about half a
 * second to open and then answers only after the app's code has run. */
const RESUME = 'sp.resume';

/** This account's cell in the commons, by which a page names its spaces. */
const COMMONS = 'sp.commons';

export function rememberResume(gateway: string, signingKey: Uint8Array): void {
  try {
    localStorage.setItem(RESUME, JSON.stringify({ gateway, signingKey: Array.from(signingKey) }));
  } catch {
    // Private mode: the app asks for itself.
  }
}

export function rememberAccount(agent: string | null): void {
  try {
    if (agent) localStorage.setItem(KEY, agent);
    else {
      localStorage.removeItem(KEY);
      localStorage.removeItem(RESUME);
      localStorage.removeItem(COMMONS);
    }
  } catch {
    // Private mode: the next start opens its socket a little later.
  }
}

/** The commons cell this account had here last, so a kept page can show before the connection. */
export function rememberedCommons(): [Uint8Array, Uint8Array] | null {
  try {
    const kept = JSON.parse(localStorage.getItem(COMMONS) ?? 'null') as number[][] | null;
    return kept?.[0] && kept[1] ? [new Uint8Array(kept[0]), new Uint8Array(kept[1])] : null;
  } catch {
    return null;
  }
}

export function rememberCommons(cell: [Uint8Array, Uint8Array]): void {
  try {
    localStorage.setItem(COMMONS, JSON.stringify(cell.map((part) => Array.from(part))));
  } catch {
    // Private mode: a kept page waits for the connection.
  }
}

/** Whoever was signed in here last, before the connection says so. */
export function rememberedAccount(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/** The answer to letting this browser back in, if `index.html` asked for it already; once only. */
export async function takeEarlyResume(): Promise<Response | undefined> {
  const page = window as { spResume?: Promise<Response | undefined> };
  const asked = page.spResume;
  delete page.spResume;
  const answer = await asked;
  return answer?.ok ? answer : undefined;
}

function take(url: URL): WebSocket | undefined {
  const page = window as { spSocket?: WebSocket };
  const socket = page.spSocket;
  delete page.spSocket;
  if (!socket) return undefined;
  if (socket.url === url.href && socket.readyState <= WebSocket.OPEN) return socket;
  socket.close();
  return undefined;
}

const opened = (socket: WebSocket): Promise<void> =>
  new Promise((resolve, reject) => {
    if (socket.readyState === WebSocket.OPEN) return resolve();
    socket.addEventListener('open', () => resolve(), { once: true });
    for (const failed of ['error', 'close'] as const)
      socket.addEventListener(failed, () => reject(new Error(failed)), { once: true });
  });

const connect = WsClient.connect.bind(WsClient);
WsClient.connect = async (url, options) => {
  const socket = take(url);
  if (!socket) return connect(url, options);
  try {
    await opened(socket);
  } catch {
    return connect(url, options);
  }
  return new WsClient(socket, url, options);
};
