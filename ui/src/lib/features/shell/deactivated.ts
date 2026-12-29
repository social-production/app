import { accountUnsaved, inNativeApp, isDeactivated, signOut } from '#lib/services/account.ts';
import { DEACTIVATED } from '#lib/services/errors.ts';
import { authNotice } from '#lib/stores/authNotice.svelte.ts';

/** Signing out reloads the page, so the reason waits in session storage until it shows. */
const KEY = 'sp.deactivated';
const MESSAGE = DEACTIVATED;

/** ADR 0088: every client refuses a deactivated account, not a server. */
async function refuseIfDeactivated(agent: string): Promise<boolean> {
  if (!(await isDeactivated(agent).catch(() => false))) return false;
  try {
    sessionStorage.setItem(KEY, '1');
  } catch {
    // Private mode: sign out without the reason.
  }
  await closedElsewhere();
  await signOut(true);
  return true;
}

const LOOK_MS = 5 * 60_000;

/** At the start, every few minutes and on coming back: another of the person's devices may have
 * closed the account while this one is open (ADR 0175). Returns the stop function. */
export function watchDeactivated(agent: string): () => void {
  let looking = false;
  const look = async (): Promise<void> => {
    if (looking || document.hidden) return;
    looking = true;
    looking = await refuseIfDeactivated(agent).catch(() => false);
  };
  void look();
  const timer = setInterval(() => void look(), LOOK_MS);
  const back = (): void => void look();
  document.addEventListener('visibilitychange', back);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', back);
  };
}

/** In the app this device may be the only one that knows the account is closed: wait until others
 * do before its copy goes (ADR 0092). */
async function closedElsewhere(): Promise<void> {
  if (!inNativeApp()) return;
  while ((await accountUnsaved().catch(() => null))?.account !== 0)
    await new Promise((resolve) => setTimeout(resolve, 10_000));
}

/** After the reload: say why the account was signed out. */
export function showDeactivatedReason(): void {
  try {
    if (sessionStorage.getItem(KEY) !== '1') return;
    sessionStorage.removeItem(KEY);
    authNotice.message = MESSAGE;
  } catch {
    // No session storage: nothing to show.
  }
}
