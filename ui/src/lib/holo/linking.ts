import { generateSigningKeyPair } from '@holochain/client';

import { keep, requireGateway } from './account.ts';
import { gatewayApi } from './gateway.ts';
import { loadSession, type KeyPair } from './keys.ts';
import { inNativeApp } from './nodes.ts';

/**
 * Linking a device with a QR code or three words (ADR 0145, approved mockup 2026-12-09).
 * A signed-out browser waits under a code; a signed-in device of a hosted account approves
 * it and the browser is signed in to that same account, as a phrase log-in would be. Any
 * device can also show its key as a code, so another device pairs with it (ADR 0024).
 */
export interface LinkWait {
  code: string;
  poll: string;
  keyPair: KeyPair;
  signingKey: Uint8Array;
  gateway: string;
}

export type LinkTarget = { kind: 'session'; device: string } | { kind: 'key'; agent: string };

/** Start waiting under a fresh code; `device` names this browser to the approving one. */
export async function waitForLink(device: string): Promise<LinkWait> {
  const gateway = requireGateway();
  const [keyPair, signingKey] = await generateSigningKeyPair();
  const { code, poll } = await gatewayApi.linkWait(gateway, {
    signingKey: Array.from(signingKey),
    device,
  });
  return { code, poll, keyPair, signingKey, gateway };
}

/** One look at the waiting code: true once approved and signed in, false while waiting. */
export async function collectLink(wait: LinkWait): Promise<boolean> {
  const answer = await gatewayApi.linkCollect(wait.gateway, wait.poll);
  if ('pending' in answer) return false;
  await keep({
    gateway: wait.gateway,
    keyPair: wait.keyPair,
    signingKey: wait.signingKey,
    ...answer,
  });
  return true;
}

/** This device's key as a code, for pairing it from another device. */
export async function myLinkCode(agent: string): Promise<string> {
  return (await gatewayApi.linkKey(requireGateway(), agent)).code;
}

/** What a typed or scanned code stands for. */
export function peekLink(code: string): Promise<LinkTarget> {
  return gatewayApi.linkPeek(requireGateway(), code);
}

/** Whether this device can sign another browser in as itself: a hosted (browser) account. */
export function canSignInOthers(): boolean {
  return !inNativeApp();
}

/** Sign the waiting browser under `code` in as this device's account. */
export async function approveLink(code: string): Promise<void> {
  const gateway = requireGateway();
  const session = await loadSession(gateway);
  if (!session) throw new Error('Please sign in again first.');
  await gatewayApi.linkApprove(gateway, {
    code,
    signingKey: Array.from(session.signingKey),
    deviceSecret: Array.from(session.deviceSecret),
  });
}
