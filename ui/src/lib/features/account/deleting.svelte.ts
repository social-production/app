import { isDeactivated } from '#lib/services/account.ts';
import {
  closeAccount,
  emptyProfile,
  myAgent,
  takeDownPosts,
  type TakenDown,
} from '#lib/services/deleteAccount.ts';
import { explain } from '#lib/services/errors.ts';
import { leaving } from '#lib/stores/leaving.svelte.ts';

/** The account being deleted on this device: kept until it is closed, so that opening the app
 * again carries on where it stopped. */
const KEY = 'sp.deleting-account';

export type DeletingStep = 'profile' | 'posts' | 'left' | 'closing' | 'leaving';

/** Deleting the signed-in account, step by step (ADR 0088). `DeletingHost` shows it over the app. */
class Deleting {
  step = $state<DeletingStep | null>(null);
  taken = $state<TakenDown>({ done: 0, total: 0 });
  error = $state('');

  async start(me: string): Promise<void> {
    remember(me);
    await this.#run('profile');
  }

  /** After an interruption: finish what this device began for this account. */
  async resume(me: string): Promise<void> {
    if (this.step || remembered() !== me) return;
    // Closed already: the shell signs a closed account out itself.
    if (await isDeactivated(me).catch(() => false)) return remember(null);
    await this.#run('profile');
  }

  /** From the "couldn't be reached" screen, or after an error. */
  again = (): Promise<void> => this.#run(this.step === 'left' ? 'posts' : (this.step ?? 'profile'));
  closeAnyway = (): Promise<void> => this.#run('closing');

  async #run(from: DeletingStep): Promise<void> {
    this.error = '';
    this.step = from;
    try {
      if (this.step === 'profile') {
        await emptyProfile();
        this.step = 'posts';
      }
      if (this.step === 'posts') {
        this.taken = await takeDownPosts((now) => (this.taken = now));
        this.step = this.taken.done < this.taken.total ? 'left' : 'closing';
      }
      if (this.step === 'closing') {
        // Closing twice fails, and the first answer may have been lost on the way.
        if (!(await isDeactivated(await myAgent()).catch(() => false))) await closeAccount();
        remember(null);
        this.step = 'leaving';
        await leaving.leave(true);
      }
    } catch (e) {
      this.error = explain(e);
    }
  }
}

export const deleting = new Deleting();

function remembered(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function remember(me: string | null): void {
  try {
    if (me) localStorage.setItem(KEY, me);
    else localStorage.removeItem(KEY);
  } catch {
    // Storage refused: an interrupted deletion then has to be started again by hand.
  }
}
