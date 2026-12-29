import { connect } from '#lib/services/account.ts';

/**
 * Building the first screen keeps a phone busy for up to a second, and everything on it waits for the
 * connection: so that starts with the code, not once the screen is up. (Kit also runs this while it
 * builds, without a browser.)
 */
export function startConnecting(): void {
  if (typeof window !== 'undefined') void connect();
}
