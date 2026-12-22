import { generateSigningKeyPair } from '@holochain/client';

import { attach, attachNative } from './connection.ts';
import { openOnDevice, retirementOnDevice, signOutOnDevice, type Retirement } from './device.ts';
import { gatewayApi, GatewayError, type GatewaySession, type OpenMode } from './gateway.ts';
import { loadSession, saveSession, type DeviceSession, type KeyPair } from './keys.ts';
import { allGateways, homeGateway, inNativeApp } from './nodes.ts';
import { createPasskey, usePasskey } from './passkeys.ts';
import { phraseToSeed } from './phrase.ts';
import { solvePow } from './pow.ts';

/** Steps the UI can show while an account flow runs. */
export type AccountStep = 'checking' | 'passkey' | 'connecting' | 'finding' | 'restoring';

/** The network has no account for these words (ADR 0128): a log-in never makes one. */
export class NoAccountError extends Error {
  constructor() {
    super('No account with this recovery phrase on this network. Check the words.');
  }
}

/** HTTP status of a gateway restore that is still waiting for the history (ADR 0128). */
const STILL_RESTORING = 503;
/** A gateway answers a waiting restore after a minute; ask again for up to this long. */
const RESTORE_TRIES = 10;
type Progress = (step: AccountStep) => void;
type BeforeShow = () => Promise<void>;

/** New account from a fresh phrase. `beforeShow` runs before the app appears. */
export function signUp(words: string[], progress: Progress, beforeShow?: BeforeShow) {
  return openWithPhrase('signup', words, progress, beforeShow);
}

/**
 * Sign in with the recovery phrase. If this site doesn't host the account yet (it was made
 * on another node or the app), it is restored here: same identity, new home.
 */
export async function signInWithPhrase(
  words: string[],
  progress: Progress,
  options: { reclaim?: boolean } = {},
): Promise<void> {
  if (inNativeApp()) return logInOnDevice(words, progress);
  // An account that moved to the desktop app comes back here only when asked (ADR 0092).
  if (options.reclaim) return restoreOnGateway(words, progress, true);
  try {
    await openWithPhrase('signin', words, progress);
  } catch (error) {
    if (!(error instanceof GatewayError && error.status === 404)) throw error;
    await restoreOnGateway(words, progress, false);
  }
}

/** Host an account this gateway doesn't have yet: its history comes from the network, which
 * can take a few minutes (ADR 0128). A 404 here means no account on the network at all. */
async function restoreOnGateway(words: string[], progress: Progress, reclaim: boolean) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await openWithPhrase('restore', words, progress, undefined, reclaim);
    } catch (error) {
      if (!(error instanceof GatewayError)) throw error;
      if (error.status === 404) throw new NoAccountError();
      if (error.status !== STILL_RESTORING || attempt >= RESTORE_TRIES) throw error;
      progress('restoring');
    }
  }
}

/**
 * Log in on this computer's own node (ADR 0090, 0128). First the hosted copies stop (so no
 * other node writes to the chain while it comes here) and the gateways say whether the
 * network knows the account; then the restore waits for the whole history. It never starts a
 * second chain under the same key: that fork is what the network warrants.
 */
async function logInOnDevice(words: string[], progress: Progress): Promise<void> {
  progress('finding');
  const seed = phraseToSeed(words);
  const retirement = await retirementOnDevice(seed);
  if ((await networkKnows(retirement)) === false) throw new NoAccountError();
  progress('restoring');
  await openOnDevice(seed, true);
  await attachNative();
}

/** Stop a desktop log-in that is still waiting for its history: the half-installed app goes
 * and nothing was written. The hosted copy can come back with "Use it here instead". */
export async function cancelLogIn(): Promise<void> {
  await signOutOnDevice(true);
}

/** Retire every gateway's hosted copy, and ask the rest whether they know the account: true
 * if one does, false if those that answered don't, null if none could tell. */
async function networkKnows(retirement: Retirement): Promise<boolean | null> {
  const answers = await Promise.all(
    allGateways().map(async (gateway) => {
      const retired = await gatewayApi.retire(gateway, retirement).catch(() => null);
      if (retired?.retired) return true;
      return (await gatewayApi.known(gateway, retirement.agent).catch(() => null))?.known ?? null;
    }),
  );
  if (answers.includes(true)) return true;
  return answers.includes(false) && !answers.includes(null) ? false : null;
}

export async function signInWithPasskey(progress: Progress): Promise<void> {
  const gateway = requireGateway();
  const ceremony = await gatewayApi.loginStart(gateway);
  progress('passkey');
  const credential = await usePasskey(ceremony.options);
  progress('connecting');
  const [keyPair, signingKey] = await generateSigningKeyPair();
  const session = await gatewayApi.loginFinish(gateway, {
    ceremony: ceremony.ceremony,
    credential,
    signingKey: Array.from(signingKey),
  });
  await keep({ gateway, keyPair, signingKey, ...session });
}

/** Save a passkey on this (signed-in) device so next time no words are needed. */
export async function addPasskey(name: string): Promise<void> {
  const gateway = requireGateway();
  const session = await loadSession(gateway);
  if (!session) throw new Error('Please sign in again first.');
  const ceremony = await gatewayApi.passkeyStart(gateway, {
    signingKey: Array.from(session.signingKey),
    deviceSecret: Array.from(session.deviceSecret),
    name,
  });
  const credential = await createPasskey(ceremony.options);
  await gatewayApi.passkeyFinish(gateway, { ceremony: ceremony.ceremony, credential });
}

async function openWithPhrase(
  mode: OpenMode,
  words: string[],
  progress: Progress,
  beforeShow?: BeforeShow,
  reclaim = false,
): Promise<void> {
  if (inNativeApp()) {
    // A new account on this device's own node: no gateway, no proof-of-work (ADR 0090).
    progress('connecting');
    await openOnDevice(phraseToSeed(words), false);
    await attachNative(beforeShow);
    return;
  }
  const gateway = requireGateway();
  const seed = Array.from(phraseToSeed(words));
  let proof: { challenge?: string; nonce?: string } = {};
  if (mode !== 'signin') {
    progress('checking');
    const { challenge, bits } = await gatewayApi.pow(gateway);
    proof = { challenge, nonce: await solvePow(challenge, bits) };
  }
  progress('connecting');
  const [keyPair, signingKey] = await generateSigningKeyPair();
  const session = await gatewayApi.open(gateway, {
    mode,
    ...proof,
    seed,
    signingKey: Array.from(signingKey),
    reclaim,
  });
  await keep({ gateway, keyPair, signingKey, ...session }, beforeShow);
}

export interface NewSession extends GatewaySession {
  gateway: string;
  keyPair: KeyPair;
  signingKey: Uint8Array;
}

/** Remember this device's session (for reloads) and connect with it. */
export async function keep(input: NewSession, beforeShow?: BeforeShow): Promise<void> {
  const session: DeviceSession = {
    gateway: input.gateway,
    agent: input.agent,
    keyPair: input.keyPair,
    signingKey: input.signingKey,
    capSecret: new Uint8Array(input.capSecret),
    deviceSecret: new Uint8Array(input.deviceSecret),
    cells: input.cells,
  };
  await saveSession(session);
  await attach(session, input.appWsUrl, input.token, beforeShow);
}

export function requireGateway(): string {
  const gateway = homeGateway();
  if (!gateway) throw new Error('No node configured (VITE_SP_GATEWAYS).');
  return gateway;
}
