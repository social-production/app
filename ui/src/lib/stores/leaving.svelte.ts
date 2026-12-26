import {
  accountUnsaved,
  inNativeApp,
  leavePhonePush,
  resumePhonePush,
  signOut,
  type Unsaved,
} from '#lib/holo/index.ts';

import { heldVotes } from './heldVotes.svelte.ts';

/** Between two looks at whether other computers hold the account. */
const LOOK_AGAIN_MS = 3_000;

/** Nothing is known to be saved until the device says so. */
const NOT_KNOWN: Unsaved = { account: 1, private: 0 };

/**
 * Leaving this device (ADR 0092). In the app, signing out deletes the device's copy of the
 * account, so it first waits until other computers hold all of it; the person can stay, or leave
 * without waiting after a plain warning. A browser's copy lives on its server: it just leaves.
 *
 * AccountGate shows the dialogs. The offer to save a copy of private chats comes before any of
 * this, on the sheet that asks (AccountSettings).
 */
class Leaving {
  step = $state<'here' | 'saving' | 'warning'>('here');
  unsaved = $state<Unsaved>(NOT_KNOWN);
  /** The account was just closed for good: only that news has to get out, not private chats. */
  closing = $state(false);
  #round = 0;

  async leave(closing = false): Promise<void> {
    // A vote just cast goes out first (ADR 0190). If it can't, stay: its bar says so and offers to
    // try again; asking to leave once more leaves. A closed account can't vote any more.
    if (!(await heldVotes.flush()) && !closing) return;
    if (!inNativeApp()) return void (await signOut());
    const round = ++this.#round;
    this.closing = closing;
    this.unsaved = NOT_KNOWN;
    this.step = 'saving';
    // First, because it writes to the account, and that has to be saved too (ADR 0186).
    await leavePhonePush();
    while (round === this.#round) {
      const unsaved = await accountUnsaved().catch(() => NOT_KNOWN);
      if (round !== this.#round) return;
      this.unsaved = unsaved;
      const saved = unsaved.account === 0 && (closing || unsaved.private === 0);
      // The app looks once more itself, and stays if something was written meanwhile.
      if (saved && (await signOut(closing).catch(() => false))) return;
      await new Promise((resolve) => setTimeout(resolve, LOOK_AGAIN_MS));
    }
  }

  /** "Sign out anyway": say what that can cost first. The wait goes on behind the warning. */
  warn(): void {
    this.step = 'warning';
  }

  stay(): void {
    resumePhonePush();
    this.#round++;
    this.step = 'here';
  }

  async leaveUnsaved(): Promise<void> {
    this.#round++;
    await signOut(true);
  }
}

export const leaving = new Leaving();
