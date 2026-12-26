/** Account flows for features (docs/IDENTITY.md): the recovery phrase always works;
 *  passkeys are an optional shortcut on devices that can store them. */
import {
  callZome,
  leavePhonePush,
  signUp,
  stringToHash,
  type AccountStep,
} from '#lib/holo/index.ts';

import { saveProfile } from './people.ts';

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
  signInWithPhrase,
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
  await signUp(words, progress, () => firstProfile(name));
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
