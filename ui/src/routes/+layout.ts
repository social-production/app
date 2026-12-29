import { startConnecting } from '#lib/features/shell/startConnecting.ts';

// Pure client-side app: data comes from a Holochain node, never from a web server.
export const ssr = false;
export const prerender = false;

startConnecting();
