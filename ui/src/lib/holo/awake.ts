/**
 * Keeps a browser account's app awake on the seed while its page is open (ADR 0149). The seed
 * puts accounts nobody has open to sleep after 10 minutes, so an open page says "still here"
 * every three minutes and again as soon as it comes back to the front. A call that finds the app
 * asleep (the phone was locked a long time) wakes it and is tried once more.
 */

import { gatewayApi, GatewayError } from './gateway.ts';

const EVERY_MS = 3 * 60_000;

let current: { gateway: string; signingKey: number[] } | undefined;
let timer: ReturnType<typeof setInterval> | undefined;
let waking: Promise<boolean> | undefined;

/** Tell the seed this page is open; `true` if the account was asleep and has just woken. */
export function pingAlive(): Promise<boolean> {
  if (!current) return Promise.resolve(false);
  const { gateway, signingKey } = current;
  waking ??= gatewayApi
    .alive(gateway, signingKey)
    .then((r) => r.woke)
    .catch((e: unknown) => {
      // Signed out from another device (ADR 0175): starting again shows the log-in page.
      if (e instanceof GatewayError && e.status === 401) location.reload();
      return false;
    })
    .finally(() => (waking = undefined));
  return waking;
}

function onVisible(): void {
  if (document.visibilityState === 'visible') void pingAlive();
}

/** Start saying "still here" for this browser session (gateway accounts only). */
export function keepAwake(gateway: string, signingKey: Uint8Array): void {
  current = { gateway, signingKey: Array.from(signingKey) };
  if (timer) return;
  timer = setInterval(() => {
    if (document.visibilityState === 'visible') void pingAlive();
  }, EVERY_MS);
  document.addEventListener('visibilitychange', onVisible);
}

/** A zome call that failed because the account's app is asleep (disabled) on the seed. */
export function asleep(error: unknown): boolean {
  if (!current) return false;
  const text = `${error instanceof Error ? error.message : ''} ${String(error)} ${JSON.stringify(error ?? '')}`;
  return /disabled|not running|not enabled|CellMissing|cell .*not found/i.test(text);
}
