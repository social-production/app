import { generateSigningKeyPair } from '@holochain/client';

import { attach, attachNative } from './connection.ts';
import { keyOnDevice, openOnDevice, signOutOnDevice } from './device.ts';
import { gatewayApi, GatewayError, type GatewaySession, type OpenMode } from './gateway.ts';
import { loadSession, saveSession, type DeviceSession, type KeyPair } from './keys.ts';
import { allGateways, homeGateway, inNativeApp } from './nodes.ts';
import { createPasskey, usePasskey } from './passkeys.ts';
import { phraseToSeed } from './phrase.ts';
import { letterboxFromWords } from './letterbox.ts';
import { solvePow } from './pow.ts';

/** Steps the UI can show while an account flow runs. */
export type AccountStep = 'checking' | 'passkey' | 'connecting' | 'finding' | 'restoring';

/** The network has no account for these words (ADR 0128): a log-in never makes one. */
export class NoAccountError extends Error {
  constructor() {
    super('No account with this recovery phrase on this network. Check the words.');
  }
}

type Progress = (step: AccountStep) => void;
type BeforeShow = () => Promise<void>;

/** New account from a fresh phrase. `beforeShow` runs before the app appears. */
export function signUp(words: string[], progress: Progress, beforeShow?: BeforeShow) {
  return openWithPhrase('signup', words, progress, beforeShow);
}

/**
 * Sign in with the recovery phrase. If this site doesn't host the account yet (it was made on
 * another node or in the app), a copy of it starts here: the same person, on one more device
 * (ADR 0175). Nothing they use elsewhere stops.
 */
export async function signInWithPhrase(words: string[], progress: Progress): Promise<void> {
  if (inNativeApp()) return logInOnDevice(words, progress);
  try {
    await openWithPhrase('signin', words, progress);
  } catch (error) {
    if (!(error instanceof GatewayError && error.status === 404)) throw error;
    await openWithPhrase('restore', words, progress).catch((e: unknown) => {
      // A 404 here means no account on the network at all.
      throw e instanceof GatewayError && e.status === 404 ? new NoAccountError() : e;
    });
  }
}

/** Log in on this computer's own node (ADR 0090): it becomes one more of the person's devices. The
 * gateways say first whether the network knows the account, so a wrong word never makes one. */
async function logInOnDevice(words: string[], progress: Progress): Promise<void> {
  progress('finding');
  const seed = phraseToSeed(words);
  if ((await networkKnows(await keyOnDevice(seed))) === false) throw new NoAccountError();
  progress('connecting');
  await openAnew(seed);
  await attachNative();
  begun = false;
  noteLetterbox(seed);
}

/** An account was put on this device here and hasn't been shown yet: a sign-up or log-in under way,
 * or one that failed half-way. */
let begun = false;

/** Open the account of `seed` on this device. The same words carry on where a failed try stopped;
 * with other words, the half-made account of that try goes first (ADR 0182). */
async function openAnew(seed: Uint8Array): Promise<void> {
  const left = begun;
  begun = true;
  try {
    await openOnDevice(seed);
  } catch (error) {
    if (!left || !String(error).includes('already has an account')) throw error;
    await signOutOnDevice(true);
    await openOnDevice(seed);
  }
}

/** Behind the open app: only adding a device from here needs it, and a log-in with the words
 * tries again. */
function noteLetterbox(words: Uint8Array): void {
  void letterboxFromWords(words).catch((e) => console.warn('letterbox not noted:', e));
}

/** Stop a log-in in the app that hasn't finished: the half-installed app goes. */
export async function cancelLogIn(): Promise<void> {
  await signOutOnDevice(true);
}

/** Ask every gateway whether it knows the account: true if one does, false if those that answered
 * don't, null if none could tell. */
async function networkKnows(agent: string): Promise<boolean | null> {
  const answers = await Promise.all(
    allGateways().map(
      async (gateway) => (await gatewayApi.known(gateway, agent).catch(() => null))?.known ?? null,
    ),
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
): Promise<void> {
  if (inNativeApp()) {
    // A new account on this device's own node: no gateway, no proof-of-work (ADR 0090).
    progress('connecting');
    const seed = phraseToSeed(words);
    await openAnew(seed);
    await attachNative(beforeShow);
    begun = false;
    noteLetterbox(seed);
    return;
  }
  const gateway = requireGateway();
  const seed = phraseToSeed(words);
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
    seed: Array.from(seed),
    signingKey: Array.from(signingKey),
  });
  await keep({ gateway, keyPair, signingKey, ...session }, beforeShow);
  noteLetterbox(seed);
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
