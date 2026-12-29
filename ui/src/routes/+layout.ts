import { connect } from '#lib/services/account.ts';

// Pure client-side app: data comes from a Holochain node, never from a web server.
export const ssr = false;
export const prerender = false;

// Building the first screen keeps a phone busy for up to a second, and everything on it waits for the
// connection: so that starts with the code, not once the screen is up. (Kit also reads this file
// while it builds, without a browser.)
if (typeof window !== 'undefined') void connect();
