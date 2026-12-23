import { t } from '#lib/i18n/index.ts';
import { decodeHashFromBase64, generateSigningKeyPair } from '@holochain/client';

import { keep, requireGateway } from './account.ts';
import { attachNative, callZome, personHere } from './connection.ts';
import { newDeviceKey, openWithPass } from './device.ts';
import { gatewayApi, type LinkTarget, type Parcel } from './gateway.ts';
import { loadSession, type KeyPair } from './keys.ts';
import { takeLetterbox } from './letterbox.ts';
import { inNativeApp } from './nodes.ts';

export type { LinkTarget } from './gateway.ts';

/**
 * Adding a device with a QR code or three words (ADR 0145, 0175): the signed-out browser or app
 * waits under a code, and any signed-in device lets it into the account.
 */
export interface LinkWait {
  code: string;
  poll: string;
  gateway: string;
  /** A browser's session keys, or the key an app will write with. */
  as: { keyPair: KeyPair; signingKey: Uint8Array } | { key: string };
}

/** Start waiting under a fresh code; `device` names this one to the approving one. */
export async function waitForLink(device: string): Promise<LinkWait> {
  const gateway = requireGateway();
  if (inNativeApp()) {
    const key = await newDeviceKey();
    return { ...(await gatewayApi.linkWait(gateway, { key, device })), gateway, as: { key } };
  }
  const [keyPair, signingKey] = await generateSigningKeyPair();
  const body = { signingKey: Array.from(signingKey), device };
  return { ...(await gatewayApi.linkWait(gateway, body)), gateway, as: { keyPair, signingKey } };
}

/** One look at the waiting code: true once approved and signed in, false while waiting. */
export async function collectLink(wait: LinkWait): Promise<boolean> {
  const answer = await gatewayApi.linkCollect(wait.gateway, wait.poll);
  if ('pending' in answer) return false;
  const handed = () => takeLetterbox(answer.letterbox);
  if ('joining' in answer) {
    if (!('key' in wait.as)) throw new Error(t('That code didn’t work. Try again.'));
    await openWithPass(wait.as.key, answer.joining);
    await attachNative(handed);
  } else {
    if ('key' in wait.as) throw new Error(t('That code didn’t work. Try again.'));
    await keep({ gateway: wait.gateway, ...wait.as, ...answer }, handed);
  }
  return true;
}

/** What a typed or scanned code stands for. */
export function peekLink(code: string): Promise<LinkTarget> {
  return gatewayApi.linkPeek(requireGateway(), code);
}

/** Let the device waiting under `code` into this account. */
export async function approveLink(code: string, target: LinkTarget): Promise<void> {
  const gateway = requireGateway();
  const session = inNativeApp() ? undefined : await loadSession(gateway);
  if (target.kind === 'browser' && session) {
    // The server already holds this account: the browser gets a session of its own there.
    const { signingKey, deviceSecret } = session;
    await gatewayApi.linkApprove(gateway, {
      code,
      signingKey: Array.from(signingKey),
      deviceSecret: Array.from(deviceSecret),
    });
    return;
  }
  const device =
    target.kind === 'app' ? target.key : (await gatewayApi.linkHost(gateway, personHere())).key;
  const made = await callZome<Record<keyof Parcel, Uint8Array>>(
    'directory',
    'health',
    'add_device',
    { device: decodeHashFromBase64(device), code },
  );
  const parcel = {
    joining: Array.from(made.joining),
    letterbox: Array.from(made.letterbox),
    signature: Array.from(made.signature),
  };
  await gatewayApi.linkApprove(gateway, { code, parcel });
}
