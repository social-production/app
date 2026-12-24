/** Account flows for features (docs/IDENTITY.md): the recovery phrase always works;
 *  passkeys are an optional shortcut on devices that can store them. */
import {
  callZome,
  signInWithPhrase as logIn,
  signUp,
  stringToHash,
  type AccountStep,
} from '#lib/holo/index.ts';

import { getProfileOnly, myAgent, saveProfile } from './people.ts';

export {
  accountUnsaved,
  addPasskey,
  cancelLogIn,
  confirmationPositions,
  connect,
  devicePasskeysAvailable,
  firstInvalidWord,
  GatewayError,
  inNativeApp,
  newPhrase,
  NoAccountError,
  phraseIsValid,
  rememberedAccount,
  signInWithPasskey,
  signOut,
  splitWords,
  type AccountStep,
  type Unsaved,
} from '#lib/holo/index.ts';

/** Create the account and its first profile; the app appears once both exist. */
export async function createAccount(
  name: string,
  words: string[],
  progress: (step: AccountStep) => void,
): Promise<void> {
  keepName(name);
  await signUp(words, progress, async () => {
    await firstProfile(name);
    keepName(null);
  });
}

export function signInWithPhrase(
  words: string[],
  progress: (step: AccountStep) => void,
): Promise<void> {
  keepName(null);
  return logIn(words, progress);
}

const SIGNING_UP = 'sp.signing-up';

/** The name of a sign-up under way, so one that was cut off still gets it (ADR 0182). */
function keepName(name: string | null): void {
  try {
    if (name === null) localStorage.removeItem(SIGNING_UP);
    else localStorage.setItem(SIGNING_UP, name);
  } catch {
    // private mode: nothing kept
  }
}

/** The account opened, but the app was closed or the network went before its name was written:
 * write it now. Does nothing for an account that has a name. */
export async function finishSignUp(): Promise<void> {
  let name: string | null = null;
  try {
    name = localStorage.getItem(SIGNING_UP);
  } catch {
    return;
  }
  if (!name) return;
  if (!(await getProfileOnly(await myAgent()))) await firstProfile(name);
  keepName(null);
}

/** The new person's profile, written before the app appears; retried while the cell warms up. */
async function firstProfile(name: string): Promise<void> {
  const profile = { name, bio: '', home_area: '', avatar: null };
  for (let attempt = 1; ; attempt++) {
    try {
      await saveProfile(profile);
      return;
    } catch (error) {
      if (attempt >= 5) throw error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
    }
  }
}

/** web's deactivateAccount (ADR 0088): a `Deactivated` record, then the account's directory
 * chain closes for good. The caller signs out afterwards. */
export async function deactivateAccount(): Promise<void> {
  await callZome<number>('directory', 'identity', 'deactivate_account');
}

/** Whether `agent` deactivated its account (every client refuses to sign it in). */
export async function isDeactivated(agent: string): Promise<boolean> {
  const since = await callZome<number | null>(
    'directory',
    'identity',
    'deactivated_since',
    stringToHash(agent),
  );
  return since !== null;
}
