/** Account flows for features (docs/IDENTITY.md): the recovery phrase always works;
 *  passkeys are an optional shortcut on devices that can store them. */
import {
  callZome,
  leavePhonePush,
  personOf,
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
  const person = await personOf(words);
  if (person) keepName({ person, name });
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

interface UnderWay {
  person: string;
  name: string;
}

/** The name of a sign-up under way in the app, so one that was cut off still gets it (ADR 0187). */
function keepName(underWay: UnderWay | null): void {
  try {
    if (underWay) localStorage.setItem(SIGNING_UP, JSON.stringify(underWay));
    else localStorage.removeItem(SIGNING_UP);
  } catch {
    // private mode: nothing kept
  }
}

function keptName(): UnderWay | null {
  try {
    return JSON.parse(localStorage.getItem(SIGNING_UP) ?? 'null') as UnderWay | null;
  } catch {
    return null;
  }
}

/** The account opened, but the app was closed or the network went before its name was written:
 * write it now. Does nothing for another person, or for an account that has a name. */
export async function finishSignUp(): Promise<void> {
  const underWay = keptName();
  if (!underWay) return;
  const me = await myAgent();
  if (me === underWay.person && !(await getProfileOnly(me))) await firstProfile(underWay.name);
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
  await leavePhonePush(); // While the account can still write its route (ADR 0186).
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
