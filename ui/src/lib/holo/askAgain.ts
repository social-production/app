/**
 * A read that failed because nobody could be reached is asked again soon (ADR 0193). Right after
 * the app starts, or a phone comes back from sleep, its engine isn't connected yet, and a page
 * that gave up then showed gaps (a picture missing, a list empty) until it was opened again.
 * Only reads: a write that failed may still have been written.
 */

/** The engine's words for "I couldn't ask anyone", as opposed to an answer. */
const NOT_REACHED =
  /iroh (connect|send)|relay not connected|relay URL is known|no connection to|response timeout|No peers|Request timed out|too-late/i;

const WAITS_MS = [400, 1_200, 3_000];
/** A read that has already taken this long isn't started over. */
const LATEST_MS = 12_000;

export function notReached(error: unknown): boolean {
  // The browser client throws Errors, the app's IPC plain objects or strings.
  const text = error instanceof Error ? error.message : '';
  return NOT_REACHED.test(`${text} ${String(error)} ${JSON.stringify(error ?? '')}`);
}

export async function askAgain<T>(read: () => Promise<T>): Promise<T> {
  const started = Date.now();
  for (let attempt = 0; ; attempt++) {
    try {
      return await read();
    } catch (error) {
      const wait = WAITS_MS[attempt];
      if (wait === undefined || !notReached(error) || Date.now() - started > LATEST_MS) throw error;
      await new Promise((done) => setTimeout(done, wait));
    }
  }
}
